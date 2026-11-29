# Objets Trouvés

1. Créez un projet sur https://supabase.com.
2. Dans SQL Editor, exécutez `supabase/schema.sql`.
3. Dans Project Settings > API, copiez l'URL du projet et la clé anon/publishable.
4. Remplacez SUPABASE_URL et SUPABASE_ANON_KEY au début de app.js.
5. Hébergez index.html, style.css et app.js sur un hébergeur statique HTTPS.

Le site comprend la recherche, les annonces internationales, la photo, les comptes e-mail/mot de passe et la messagerie privée. Sans Supabase configuré, les annonces d'exemple sont visibles, mais les comptes, publications et messages ne fonctionnent pas.

Avant un lancement public, ajoutez modération, signalement, anti-spam, politique de confidentialité, conditions d'utilisation et tests de sécurité. Le rôle admin est prévu dans la base mais l'interface d'administration n'est pas incluse dans cette version. Ne partagez jamais la clé service_role.


## Mode aperçu sans Supabase (correction)
Les boutons « J’ai trouvé un objet » et « Déclarer un objet » ouvrent le formulaire même sans Supabase. Les annonces créées dans ce mode sont enregistrées dans le navigateur et restent visibles uniquement sur cet appareil. Les comptes et la messagerie privée entre plusieurs personnes nécessitent toujours Supabase.
