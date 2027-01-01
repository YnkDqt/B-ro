# saisons
Dire qu'un jeu est en cours pour une saison (Championnat des Étoiles 26/27, poker 2027) : qui joue, une fin et un rappel si on veut. À ne pas confondre avec la saison du classement général (`classements/saison.js`).
`BlocSaison` (sur la page du jeu), `PageLancerSaison` (lancer, modifier, supprimer). `calcul.js` (pur, testé). Le bloc « En cours » de l'accueil et de Jeux est `pages/EnCours.jsx`.
Base : `saisons_jeu` (31_saisons_jeu.sql). Une seule en cours par jeu. Le classement final la termine : un match pour un jeu joué ailleurs (`resultats/PageMatch`), sinon une année du palmarès sans points (`palmares/PageAnneePassee`). Ce classement effacé, elle reprend. Rappel le jour de la fin, puis une semaine après.
