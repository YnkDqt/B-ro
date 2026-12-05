# noyau
Client Supabase unique (`supabase.js`), connexion par code e-mail et session (`auth.js`), accès base centralisé (`base.js`) : aucune requête Supabase ailleurs.
Modules purs testés : `saisie.js` (e-mail, code, pseudo, messages d'erreur), `migrations.js` (fichiers SQL attendus), `theme.js`.
Nouveau fichier SQL : l'ajouter à `MIGRATIONS_ATTENDUES` dans `migrations.js`.
