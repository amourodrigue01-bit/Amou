// Configurez ces deux valeurs avec votre projet Supabase (voir README.md).
const SUPABASE_URL = "https://gjataomshezfzgkhrqjq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdqYXRhb21zaGV6Znpna2hycWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMTc1ODgsImV4cCI6MjExMTc5MzU4OH0.sBEE7lcogy-KsGqLz581nlvgMNjhzdBGoHnelUG5pHc";
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = id => document.getElementById(id);
const demoListings = [
 {id:"demo1",title:"Sac à dos noir trouvé près d’un arrêt",status:"found",category:"Sacs et accessoires",country:"Togo",city:"Lomé · Tokoin",event_date:"2026-11-25",description:"Sac à dos noir avec une petite attache rouge. Trouvé près de l’arrêt de bus. Le propriétaire pourra décrire son contenu.",image_url:"",created_at:"2026-11-25T10:00:00Z"},
 {id:"demo2",title:"Téléphone retrouvé dans un taxi",status:"found",category:"Électronique",country:"Bénin",city:"Cotonou · Haie Vive",event_date:"2026-11-24",description:"Téléphone avec coque bleue, retrouvé sur la banquette arrière d’un taxi.",image_url:"",created_at:"2026-11-24T10:00:00Z"},
 {id:"demo3",title:"Portefeuille marron perdu",status:"lost",category:"Sacs et accessoires",country:"France",city:"Paris · 11e",event_date:"2026-11-22",description:"Portefeuille en cuir marron. Merci de ne pas publier les documents qu’il pourrait contenir.",image_url:"",created_at:"2026-11-22T10:00:00Z"}
];
let listings = [...demoListings], user = null, authMode = "login", activeListing = null, activeConversation = null, messageChannel = null, refreshTimer = null;

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000)}
function showModal(id){$(id).classList.remove("hidden")}
function hideModal(id){$(id).classList.add("hidden")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest(".modal").classList.add("hidden")));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.add("hidden")}));
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function dateLabel(d){if(!d)return "";return new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"})}
function render(){
 const q=$("searchInput").value.trim().toLowerCase(),cat=$("categoryFilter").value,place=$("placeFilter").value.trim().toLowerCase();
 let rows=listings.filter(x=>(!q||(x.title+" "+x.description+" "+x.category).toLowerCase().includes(q))&&(!cat||x.category===cat)&&(!place||(x.country+" "+x.city).toLowerCase().includes(place)));
 rows.sort((a,b)=>$("sortFilter").value==="new"?new Date(b.created_at)-new Date(a.created_at):new Date(a.created_at)-new Date(b.created_at));
 $("resultCount").textContent=`${rows.length} annonce${rows.length>1?"s":""} trouvée${rows.length>1?"s":""}`;
 $("listingGrid").innerHTML=rows.map(x=>`<article class="listing-card" data-id="${escapeHTML(x.id)}"><div class="listing-image">${x.image_url?`<img src="${escapeHTML(x.image_url)}" alt="">`:`<div class="placeholder-art">${x.category==="Électronique"?"📱":x.category==="Documents"?"📄":x.category==="Clés"?"🔑":x.category==="Bijoux"?"💍":x.category==="Vêtements"?"🧥":"🎒"}</div>`}<span class="status-tag ${x.status}">${x.status==="found"?"OBJET TROUVÉ":"OBJET PERDU"}</span></div><div class="card-content"><div class="card-meta"><span>${escapeHTML(x.category)}</span><span>${dateLabel(x.event_date)}</span></div><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.description.slice(0,105))}${x.description.length>105?"…":""}</p><div class="card-location">⌖ &nbsp;${escapeHTML(x.city)}, ${escapeHTML(x.country)}</div></div></article>`).join("");
 $("emptyState").classList.toggle("hidden",rows.length!==0);
 document.querySelectorAll(".listing-card").forEach(c=>c.addEventListener("click",()=>openDetail(c.dataset.id)));
}
async function loadListings(){
 if(!db){listings=[...demoListings];render();return}
 const {data,error}=await db.from("listings").select("*").eq("is_active",true).order("created_at",{ascending:false}).limit(100);
 if(error){console.error(error);toast("Impossible de charger les annonces.");return}
 listings=data||[];render();
}
function openDetail(id){
 activeListing=listings.find(x=>x.id===id);if(!activeListing)return;
 const x=activeListing;
 $("detailContent").innerHTML=`${x.image_url?`<img class="detail-photo" src="${escapeHTML(x.image_url)}" alt="Photo de l’objet">`:`<div class="detail-photo placeholder-art">🔎</div>`}<div class="card-meta" style="margin-top:18px"><span>${escapeHTML(x.category)}</span><span>${x.status==="found"?"OBJET TROUVÉ":"OBJET PERDU"}</span></div><h2>${escapeHTML(x.title)}</h2><p class="detail-description">${escapeHTML(x.description)}</p><p class="detail-description">⌖ ${escapeHTML(x.city)}, ${escapeHTML(x.country)}<br>◷ ${dateLabel(x.event_date)}</p><div class="detail-actions"><button class="btn btn-dark" id="contactOwner">Contacter en privé ↗</button></div><p class="form-message">Ne partagez pas de code, mot de passe ou information bancaire dans la conversation.</p>`;
 $("contactOwner").addEventListener("click",startConversation);showModal("detailModal");
}
async function startConversation(){
 if(!db){toast("La messagerie nécessite la configuration Supabase.");return}
 if(!user){hideModal("detailModal");setAuthMode("login");showModal("authModal");toast("Connectez-vous pour envoyer un message.");return}
 if(activeListing.user_id===user.id){toast("Vous ne pouvez pas vous contacter vous-même.");return}
 const {data:convId,error}=await db.rpc("get_or_create_conversation",{p_listing_id:activeListing.id});
 if(error){toast(error.message);return}
 activeConversation=convId;hideModal("detailModal");$("chatAbout").textContent=activeListing.title;showModal("chatModal");await loadMessages();
 if(messageChannel)db.removeChannel(messageChannel);
 messageChannel=db.channel("chat-"+convId).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+convId},payload=>appendMessage(payload.new)).subscribe();
}
function appendMessage(m){
 const node=document.createElement("div");node.className="bubble"+(m.sender_id===user?.id?" mine":"");node.innerHTML=`${escapeHTML(m.body)}<small>${new Date(m.created_at).toLocaleString("fr-FR",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"short"})}</small>`;$("messages").appendChild(node);$("messages").scrollTop=$("messages").scrollHeight;
}
async function loadMessages(){
 const {data,error}=await db.from("messages").select("*").eq("conversation_id",activeConversation).order("created_at");
 if(error){$("chatMessage").textContent=error.message;return}
 $("messages").innerHTML="";(data||[]).forEach(appendMessage);
}
function setAuthMode(mode){authMode=mode;$("authTitle").textContent=mode==="login"?"Heureux de vous revoir.":"Créer votre compte";$("authSubmit").textContent=mode==="login"?"Se connecter":"Créer mon compte";$("switchAuth").innerHTML=mode==="login"?'Pas encore de compte ? <button type="button">Créer un compte</button>':'Déjà inscrit ? <button type="button">Se connecter</button>';$("switchAuth").querySelector("button").onclick=()=>setAuthMode(mode==="login"?"signup":"login");$("authMessage").textContent=""}
$("loginBtn").onclick=()=>{setAuthMode("login");showModal("authModal")};
$("switchAuth").querySelector("button").onclick=()=>setAuthMode("signup");
$("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!db){$("authMessage").textContent="Configurez Supabase dans app.js pour activer les comptes.";return}
 const email=$("authEmail").value,password=$("authPassword").value;$("authMessage").textContent="Patientez…";
 const result=authMode==="login"?await db.auth.signInWithPassword({email,password}):await db.auth.signUp({email,password});
 if(result.error){$("authMessage").textContent=result.error.message;return}
 if(authMode==="signup"&&!result.data.session){$("authMessage").textContent="Compte créé. Vérifiez votre e-mail pour confirmer votre adresse.";return}
 user=result.data.user;hideModal("authModal");updateAccount();toast("Connexion réussie.");});
async function updateAccount(){
 $("loginBtn").classList.toggle("hidden",!!user);$("accountBtn").classList.toggle("hidden",!user);
 if(user){$("accountBtn").textContent=(user.email||"U").slice(0,1).toUpperCase();$("accountBtn").onclick=async()=>{if(confirm("Voulez-vous vous déconnecter ?")){await db.auth.signOut();user=null;updateAccount();toast("Vous êtes déconnecté.");}}}
}
function openPublish(){if(!db){toast("Connectez Supabase pour publier une annonce visible par tous.");return}if(!user){setAuthMode("login");showModal("authModal");toast("Connectez-vous pour publier une annonce.");return}$("listingMessage").textContent="";showModal("publishModal")}
["publishTop","heroPublish","ctaPublish"].forEach(id=>$(id).onclick=openPublish);
$("listingForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!user||!db)return;
 const msg=$("listingMessage");msg.textContent="Publication en cours…";
 let image_url=null;const file=$("photo").files[0];
 if(file){if(!file.type.startsWith("image/")||file.size>5*1024*1024){msg.textContent="Choisissez une image de 5 Mo maximum.";return}
 const ext=file.name.split(".").pop().toLowerCase(),path=`${user.id}/${crypto.randomUUID()}.${ext}`;
 const up=await db.storage.from("listing-photos").upload(path,file,{upsert:false,contentType:file.type});
 if(up.error){msg.textContent="Photo : "+up.error.message;return}
 image_url=db.storage.from("listing-photos").getPublicUrl(path).data.publicUrl;
 }
 const payload={user_id:user.id,title:$("title").value.trim(),status:$("status").value,category:$("category").value,country:$("country").value.trim(),city:$("city").value.trim(),event_date:$("eventDate").value,description:$("description").value.trim(),image_url};
 const {error}=await db.from("listings").insert(payload);
 if(error){msg.textContent=error.message;return}
 $("listingForm").reset();hideModal("publishModal");await loadListings();toast("Votre annonce est publiée.");
});
$("messageForm").addEventListener("submit",async e=>{e.preventDefault();const body=$("messageInput").value.trim();if(!body||!activeConversation)return;
 const {error}=await db.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,body});
 if(error){$("chatMessage").textContent=error.message;return}$("messageInput").value="";});
["searchInput","categoryFilter","placeFilter","sortFilter"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",render));
$("searchBtn").onclick=render;$("loadDemo").onclick=()=>{if(!db){listings=[...demoListings];render();toast("Exemples chargés.");}else loadListings()};
async function init(){
 if(db){const {data}=await db.auth.getSession();user=data.session?.user||null;db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;updateAccount()});}
 updateAccount();await loadListings();
}
init();
