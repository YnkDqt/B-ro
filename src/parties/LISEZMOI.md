# parties
Compter une partie en direct. `PageCompter` (façon de compter, joueurs, options), `PagePartie` (le compteur, les règles, la fin), `CartePartie` (reprendre), `saisies/` (un écran par moteur).
Une partie est une liste de coups rejouée par un moteur pur (`moteurs/`, testés) : annuler, c'est enlever le dernier coup. Format : `{ jeu, nom, compteur, moteur, options, camps, coups }`, dans `parties.etat` (14_parties.sql).
Fléchettes : un coup = une fléchette `{ d: [valeur, multiplicateur] }`, saisie par `saisies/Fleches`. Les anciennes parties, une volée par coup, se rejouent toujours.
Courses (moteur `chrono`) : Départ puis un nom à chaque arrivée, ou le temps lu sur une montre ; un temps se corrige même après la fin. `course.js` (pur, testé) : parcours facultatif (`etat.parcours` : lieu, km, D+), allure ou vitesse, écart. Le score enregistré est en secondes, `src/resultats/scores.js` l'écrit partout.
Revoir un match : `deroule.js` (pur, testé) relit les coups d'une partie finie (`parties.resultat_id`) et `Deroule` les affiche dans le détail du match. Un match noté à la main n'a que son score.
Voix (501, 301, cricket), en anglais, sur le téléphone qui saisit :
- `phrases.js` (pur, testé) : tout ce qu'elle sait dire, un identifiant par phrase = un fichier dans `public/voix/{homme,femme}`. En ajouter une : à la fin de sa liste, puis refabriquer les sons (`scripts/voix`).
- `annonces.js` (pur, testé) : en fin de tour, score, pique au hasard sur un raté (ou bravo dès 140), « You require » pour le suivant s'il peut finir, réaction du public.
- `lecteurVoix.js` enchaîne les sons (Web Audio) ; `useVoix.js` relie le tout et retombe sur la voix du téléphone si un son manque. `ReglerVoix` (homme, femme, coupée, public) s'ouvre depuis la partie et les Réglages ; le choix est dans les métadonnées du compte Supabase (`flechettes`), sans table.
`usePartie.js` : affichage immédiat, envoi en file, nouvel essai sans réseau, coups gardés sur le téléphone et renvoyés à la réouverture si personne n'a joué entre-temps, relecture toutes les 2,5 s pour suivre sur un autre téléphone, version du serveur en cas de conflit, écran allumé. `partie.js` : pur, testé.
« Enregistrer » appelle `conclure_partie`, qui passe par le même chemin qu'un match noté à la main (confirmation, Elo).
Revanche : après une partie comptée, la même repart en un geste, l'autre côté commence ; depuis un vieux match, `PageCompter` s'ouvre avec les mêmes joueurs (`params.camps`).
Avant de compter : équipes au hasard ou équilibrées selon l'Elo du jeu, et qui commence (`tirage.js`, pur, testé) ; l'enjeu (`etat.enjeu`, voir `src/paris/enjeux.js`).
En pause (`PagePause`, `enPause`) : où on en était, et des mots ou photos du plateau (`NotesPartie`, table `notes_partie`), relus ensuite dans le détail du match. Sans nouvelle, une partie est abandonnée après 7 jours, 90 si elle a une note. `etat.tournoi` : la partie prend sa place dans un tournoi (`src/tournois`).
