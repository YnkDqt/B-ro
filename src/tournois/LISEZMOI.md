# tournois
Un tournoi entre potes : `PageTournoi` (jeu, joueurs, équipes, formule, tirage), `PageTableau` (prochain match, championnat, tableau), `ModaleScore` (noter sans compter), `CarteTournoi` (accueil, jeux).
La base garde les camps dans l'ordre du tirage (`tournois`, 21_tournois.sql) ; chaque match est un résultat ordinaire, rattaché par sa place (`resultats.tournoi_match` : `p-tour-numéro` en championnat, `a-tour-numéro` dans le tableau).
`tableau.js` (pur, testé) en déduit tout : matchs, classement (3 points, 1 à égalité, puis écart et points marqués), qualifiés, vainqueurs, co-champions. Corriger un match corrige donc le tournoi. Un match en attente de confirmation avance déjà le tableau ; contesté, il se rejoue.
De 3 à 16 camps en élimination, 10 au plus en championnat. Une égalité dans le tableau se rejoue.
