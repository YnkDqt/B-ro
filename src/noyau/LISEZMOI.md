# noyau
Client Supabase unique (`supabase.js`), connexion e-mail + mot de passe, création de compte et session (`auth.js`), accès base centralisé (`base.js`) : aucune requête Supabase ailleurs.
Modules purs testés : `saisie.js` (e-mail, mot de passe, pseudo, messages d'erreur), `migrations.js` (fichiers SQL attendus), `theme.js`.
Nouveau fichier SQL : l'ajouter à `MIGRATIONS_ATTENDUES` dans `migrations.js`.
