# concours
Un concours avec un animateur : il prépare, ouvre les questions, lit les réponses, donne les points ; chacun répond sur son téléphone. Activité seule, match au classement, ou épreuve d'une olympiade.
`PageAnimer` (quoi, qui joue, équipes, écrit ou à voix haute, compte ou non), `PageConcours` (en direct, puis le podium) avec `VueAnimateur` (`ModaleQuestions`, `ModaleQuestion`, `Corriger`) ou `VueJoueur`, `CarteConcours` (accueil, jeux, bouton +).
Base : `concours`, `concours_camps`, `concours_questions`, `concours_reponses` (28_concours.sql). Questions et réponses n'ont aucune lecture directe : `lire_concours` rend à chacun ce qu'il a le droit de voir (`useConcours` la relit toutes les 2,5 s). Une question : cachée, ouverte, fermée, révélée.
Qui anime ne joue pas, donc son verdict compte tout de suite. Dans une olympiade, il gagne sa propre moyenne (`src/olympiades/calcul.js`).
`calcul.js` (pur, testé) : lire une liste collée, reconnaître une bonne réponse (accents, articles, une faute de frappe, variantes « a / b »), mêmes points pour la même réponse, classement.
