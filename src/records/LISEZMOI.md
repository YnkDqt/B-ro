# records
Performances (temps ou score), preuves photo, Mur des records (`PageRecords.jsx`).
Preuve : `image.js` réduit à 1600 px et réencode en JPEG (métadonnées et GPS supprimés), `envoiPreuve.js` l'envoie dans le bucket privé `preuves/<groupe>/`. Affichage par adresse temporaire (`VoirPreuve.jsx`).
Règles pures testées : `valeurs.js` (lecture et affichage des temps et scores), `regles.js` (droits, record précédent, records détenus). Le calcul des records est en base (`v_records_historique`, 06_records.sql).
