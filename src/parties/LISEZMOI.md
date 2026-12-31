# parties
Compter une partie en direct. `PageCompter` (façon de compter, joueurs, options), `PagePartie` (le compteur, les règles, la fin), `CartePartie` (reprendre), `saisies/` (un écran par moteur).
Une partie est une liste de coups rejouée par un moteur pur (`moteurs/`, testés) : annuler, c'est enlever le dernier coup. Format : `{ jeu, nom, compteur, moteur, options, camps, coups }`, dans `parties.etat` (14_parties.sql).
Fléchettes : un coup = une fléchette `{ d: [valeur, multiplicateur] }`, saisie par `saisies/Fleches`. Les anciennes parties, une volée par coup, se rejouent toujours.
Revoir un match : `deroule.js` (pur, testé) relit les coups d'une partie finie (`parties.resultat_id`) et `Deroule` les affiche dans le détail du match. Un match noté à la main n'a que son score.
Voix (501, 301, cricket) : `annonces.js` (pur, testé) choisit le texte anglais en fin de tour, score puis pique au hasard s'il y a un raté ; `useVoix.js` le fait dire par le téléphone qui saisit, `BoutonVoix` la coupe (retenu tant que l'app reste ouverte).
`usePartie.js` : affichage immédiat, envoi en file, nouvel essai sans réseau, relecture toutes les 2,5 s pour suivre sur un autre téléphone, version du serveur en cas de conflit, écran allumé. `partie.js` : pur, testé.
« Enregistrer » appelle `conclure_partie`, qui passe par le même chemin qu'un match noté à la main (confirmation, Elo).
Revanche : après une partie comptée, la même repart en un geste, l'autre côté commence ; depuis un vieux match, `PageCompter` s'ouvre avec les mêmes joueurs (`params.camps`).
