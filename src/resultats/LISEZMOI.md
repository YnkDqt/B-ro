# resultats
Noter un match (`PageMatch` : équipes, ou `OrdreArrivee` pour chacun pour soi avec ex æquo ; date au choix pour une partie passée), `BandeMatch` (journal), `DetailResultat` (confirmer, contester, corriger, effacer), soirées (`CarteSoiree`, `ModaleSoiree`).
Purs et testés : `regles.js` (camps, erreurs, droits), `phrases.js`, `jeux.js` (équipes ou chacun pour soi), `places.js`, `scores.js` (points, ou temps pour une course), `bilan.js`. Le serveur revérifie tout et trace dans `change_log`.
Si personne en face n'a de compte, le match compte tout de suite (`valider_si_seul`) ; sinon un adversaire confirme.
`ApresMatch` : titre gagné, enjeu, photo de la partie (une par match, bucket privé), image à partager ; sur l'écran de réussite et dans le détail.
