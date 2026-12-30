# groupes
La bande : `PageBande` (ajout de plusieurs noms d'un coup, invitation, retrait avec « Annuler » ; retirer un inscrit est réservé à qui a créé le groupe), `PagePote` (face à face, couleur, nom), `PageGroupe` (« Mes groupes » : changer, créer, refaire une édition, renommer, archiver, quitter), `ReprendrePote` (« c'est moi »), `SansGroupe`, `RejoindreParLien`.
Un pote sans compte est un `joueurs` sans `user_id` (12_potes_records.sql). Il joue tout de suite ; un lien à son nom lui rend tout son historique à l'inscription.
`joueurs.js` (noms, tri, joueur d'un id), `invitation.js` : purs et testés. `partage.js` : partage du téléphone, sinon copie. `useGroupes.js` : mes groupes et le groupe courant.
Un groupe archivé (`archive_le`) se relit mais refuse toute saisie, en base comme à l'écran. « Refaire une édition » (`refaire_groupe`, 15_groupes.sql) crée un groupe neuf avec les mêmes membres, potes, couleurs, jeux et records, sans les scores ni les objectifs ; `editions.js` propose son nom (pur, testé).
Droits en base : lecture réservée aux membres actifs ; écritures par fonctions SQL vérifiées. À venir : réintégrer un membre retiré.
