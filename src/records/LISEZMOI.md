# records
Mur (`PageMur`, avec les champions en tête : `palmares/BlocChampions`), fiche d'un record (`PageFiche`), noter un record (`PageRecord` : chercher, choisir ou inventer ; `PageMarque` : la valeur, la personne, la photo, la date, et `OuCaVa` : mes records à moi plus les groupes cochés, par `noterMarque`).
Un record est une `disciplines` de type performance : nom, catégorie libre, sens (plus grand ou plus petit gagne), unité écrite. `catalogue.js` : idées toutes prêtes, créées en base au premier usage (`recordEnBase.js`). `comparerRecords` range partout par catégorie, puis par distance lue dans le nom (`distanceDe`), puis par nom. Les idées sont repliées en bas du mur.
Trail : un record dont l'unité est « km-effort » se note en distance et dénivelé (`trailSaisi`, `detailTrail` dans `valeurs.js`) ; la base recalcule la valeur (18_trail.sql). Temps facultatif : à effort égal, le plus rapide passe devant (`passeDevant`, même règle en base).
`DetailPerf` : la marque, ce qu'on peut en faire, et `ChangerDate` (l'auteur ou le joueur, sans nouvelle confirmation : l'ordre des records suit la saisie, pas la date).
`Valeur` : la marque en gros, son unité en petit.
Preuve : `image.js` réduit à 1600 px et réencode en JPEG (GPS supprimé), bucket privé `preuves/<groupe>/`, affichage par adresse temporaire (`VoirPreuve`).
Purs et testés : `valeurs.js` (temps et nombres), `regles.js` (droits, détenteurs), `catalogue.js`. Les records sont calculés en base (`v_records_historique`).
« Je vais le battre » : `ModaleAnnoncer` (1 semaine, 1 mois, 3 mois), `Annonces` (fiche, accueil), `annonces.js` (pur, testé) ; tenue ou ratée, c'est la base qui le dit (`v_annonces`). `Photo` affiche toute image du bucket privé.
`course.js` (pur, testé) et `GarderTemps` : le temps d'une course, d'une sortie à vélo ou de natation part dans mes records, déjà rempli (`params.depart`) ; distance inconnue, on la demande ; avec du D+, le trail est proposé aussi.
