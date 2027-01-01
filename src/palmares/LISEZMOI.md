# palmares
Les années passées de n'importe quel jeu : qui a gagné quand, même sans le reste du classement. Ça ne touche ni aux points ni au titre en cours.
`AnneesDuJeu` (sur la page d'un jeu), `PageAnneePassee` (noter ou corriger une année, puis enchaîner sur celle d'avant), `Champions` (les titres, puis la frise : une case par année, 3 par ligne sur téléphone, 5 sur ordinateur) et `ChampionSeul` (partagés avec les pronos foot). `calcul.js` (pur, testé).
Base : `annees_jeu` (30_annees_passees.sql). Une place inconnue reste vide, jamais un zéro. Un jeu qui dure une saison y ajoute ses classements finaux confirmés, sans les recopier. Les pronos foot gardent leurs années dans `pronos_saisons`.
