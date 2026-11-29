# Objets Trouvés — site complet (MVP connecté)

## Fichiers
- `index.html` : interface du site
- `style.css` : design responsive
- `app.js` : recherche, annonces, comptes, messagerie privée
- `supabase/schema.sql` : tables, fonctions, stockage et règles de sécurité RLS

## Installation
1. Créez un projet sur https://supabase.com
2. Ouvrez **SQL Editor**, collez `supabase/schema.sql` puis cliquez sur Run.
3. Dans **Project Settings → API**, copiez Project URL et la clé `anon` / `publishable`.
4. Ouvrez `app.js` et remplacez `SUPABASE_URL` et `SUPABASE_ANON_KEY` par vos valeurs.
5. Hébergez les fichiers sur un hébergeur statique HTTPS (Netlify, Vercel ou GitHub Pages).

## Configuration conseillée
- Dans Supabase Authentication, configurez l'URL de votre site dans Site URL et Redirect URLs.
- Pour tester, désactivez temporairement la confirmation e-mail uniquement dans un environnement de test. En production, gardez la confirmation activée.
- Créez un compte normal puis, depuis SQL Editor, promouvez ce compte en admin avec la requête commentée à la fin de `schema.sql`.
- Les clés publiques `anon` sont destinées au navigateur et protégées par RLS. Ne publiez jamais `service_role`.

## Fonctions
- annonces publiques internationales (pays + ville)
- recherche par mot-clé, catégorie et lieu
- publication réservée aux utilisateurs connectés, avec photo
- comptes e-mail / mot de passe
- conversations privées entre l'auteur d'une annonce et un utilisateur intéressé
- contrôle d'accès aux conversations et messages via RLS
- exemples de démonstration disponibles sans configuration

## Limites à traiter avant un lancement public
Ce projet est un MVP fonctionnel, pas encore une plateforme auditée pour un déploiement à grande échelle. Ajouter avant lancement : modération et signalement d'annonces, limitation anti-spam, vérification des images, procédure de suppression/export des données, politique de confidentialité/conditions d'utilisation, sauvegardes, et tests de sécurité. L'administration doit être ajoutée comme interface dédiée; le rôle admin est prévu dans la base mais n'est pas encore affiché dans le front.
'''
}
for name, content in files.items():
    (root/name).write_text(content, encoding="utf-8")
zip_path=Path("/mnt/data/objets-trouves-site-complet-design.zip")
with zipfile.ZipFile(zip_path,"w",zipfile.ZIP_DEFLATED) as z:
    for p in root.rglob("*"):
        if p.is_file():
            z.write(p, p.relative_to(root.parent))
print(zip_path, zip_path.stat().st_size)