# resultats
Saisie rapide (`Saisie.jsx`, 1 contre 1 ou 2 contre 2, mêmes équipes, égalité, score des perdants facultatif), Fil (`PageFil.jsx`, cartes à confirmer en premier), contestation, correction, annulation.
Règles pures testées : `regles.js` (camps, erreurs, droits de confirmer, reprise des équipes). Le serveur (04_resultats.sql) revérifie tout et trace chaque action dans `change_log`.
À venir : saisie à 3 camps ou plus (le schéma et l'Elo le gèrent déjà), relances (S9).
