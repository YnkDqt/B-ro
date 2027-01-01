# entrainement
S'entraîner en solo : on choisit un jeu, puis un exercice (501, bowling, yams, mölkky, lancers francs, jongles…). Une séance n'entre ni dans le classement ni dans le journal, et son auteur est seul à la lire (table `entrainements`, 17_bande.sql et 22_solo_paris.sql).
`exercices.js` (pur, testé) : le catalogue, par jeu de l'app ; en ajouter un ne demande pas de SQL. `regles.js` (pur, testé) déroule une séance et calcule les stats ; 501, bowling, yams et mölkky réutilisent les moteurs et les saisies de `parties/`. `Saisies.jsx` : ce qu'on touche pendant la séance.
En base, `fleches` = coups joués, `touches` = réussis, `score` = total de la partie.
Limite : la séance n'est en base qu'à la fin ; fermer l'app avant la perd.
