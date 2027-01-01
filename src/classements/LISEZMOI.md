# classements
Elo calculé en base (05_elo.sql). `PageClassement` : la saison (matchs + objectifs, classé à 3), chaque jeu, les records tenus. `Notice` : comment on compte les points.
`elo.js` : même formule que la base, pour l'aperçu à la saisie seulement. `lignes.js` : mise en forme, phrases, courbe de la saison. `saison.js` : la durée choisie par le groupe (un an, trois mois, sans fin), ses dates et ses mots ; mêmes dates que `debut_saison` en base. Tous testés.
À venir : affichage de l'Elo des paires (déjà calculé, table `elo_paires`).
La saison montre aussi les champions du monde de chaque jeu (`src/titres`).
