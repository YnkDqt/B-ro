# noyau
Client Supabase unique (`supabase.js`, avec `rpc`), session (`auth.js`), accès base par domaine (`base-*.js`) : aucune requête Supabase ailleurs. `useAction.js` : lancer une écriture, erreur et attente comprises.
Modules purs testés : `saisie.js`, `erreurs.js`, `migrations.js` (fichiers SQL attendus), `theme.js`, `temps.js` (saison, dates).
Nouveau fichier SQL : l'ajouter à `MIGRATIONS_ATTENDUES` dans `migrations.js`.
