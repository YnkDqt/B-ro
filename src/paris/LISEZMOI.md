# paris
Paris entre amis, sans argent. `PagePari` (lancer), `PageParis` (tous les défis, paris et gages), `CartePari`, `CarteGages`.
Un pari dure jusqu'à 50 ans : réponse modifiable jusqu'à `ferme_le` (un mois au plus), puis scellée jusqu'à `verdict_le` ; rappels par la base (`rappel_pari`, 22_solo_paris.sql), chaque année ou chaque mois selon la durée. On peut trancher avant la date : un membre donne le résultat, un autre confirme (résolu d'office s'il est seul inscrit). Un autre membre que le débiteur marque le gage « Fait ».
`regles.js` : droits, répartition, échéances (pur, testé). États et gages dus viennent de la base (`v_defis`, `v_gages`).
Enjeu d'une partie (`enjeux.js`, pur, testé) : ordre des chambres, l'addition, ou un gage surprise pour le dernier, tiré par la base à la fin dans la liste du groupe (`ListeGages`, `PageGages`, dans les Réglages). Un gage dû rejoint `v_gages`.
