# noyau
Client Supabase unique (`supabase.js`, avec `rpc`), session (`auth.js`), accès base par domaine (`base-*.js`) : aucune requête Supabase ailleurs. `useAction.js` : lancer une écriture, erreur et attente comprises.
Ne rien perdre : `brouillon.js` garde sur ce téléphone les saisies pas encore enregistrées (24 h, 5 au plus, par compte, groupe et page) et les derniers points d'une partie ; effacé une fois enregistré et à la déconnexion. Dans une page, `useSaisie(nom, départ)` remplace `useState` pour ce que la personne tape, et `useOublier()` s'appelle après l'enregistrement. Jamais de photo.
Modules purs testés : `saisie.js`, `erreurs.js`, `migrations.js` (fichiers SQL attendus), `theme.js`, `temps.js` (dates).
Nouveau fichier SQL : l'ajouter à `MIGRATIONS_ATTENDUES` dans `migrations.js`.
