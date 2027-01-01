# pages
Coquille (barre du bas sous 768 px, rail au-dessus, avec « Classement » et « Réglages » en plus ; le nom du groupe, sous le logo ou à côté, ouvre la bande), `EnCours` (parties, tournois, olympiades, concours, pronos et saisons en cours, sur l'accueil et en haut de Jeux), Accueil en trois blocs (`AToiDeJouer` : on t'attend ; dernières nouvelles ; `DansLeGroupe` : toi dans le groupe), bouton + (`PageAjouter` : lancer une partie, nouveau record, partie déjà jouée, défi, pari), écran de réussite (`PageBravo`).
`navigation.js` : pages, onglets, règle du bouton retour (pure, testée). `usePage.js` : page courante et paramètres reliés à l'historique du téléphone. `useDonnees.js` : toutes les données du groupe, chargées une fois. `useActions.js` : pastille de l'Accueil.
`accueil.js` : ce qui m'attend, « c'est moi » (pur, testé).
Chaque page du groupe reçoit `app` (groupe, moi, donnees, allerA, retour, recharger) et `params`.
