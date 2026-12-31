# entrainement
Fléchettes en solo : 501, tour du cadran, doubles. Une séance n'entre ni dans le classement ni dans le journal, et son auteur est seul à la lire (table `entrainements`, 17_bande.sql).
`regles.js` (pur, testé) déroule une séance et calcule les stats ; le 501 réutilise le moteur et la saisie de `parties/`.
Limite : la séance n'est en base qu'à la fin ; fermer l'app avant la perd.
