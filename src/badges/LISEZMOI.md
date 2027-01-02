# badges
Le mur des badges, sur « Moi » (tous mes groupes) et chez un pote (groupe commun, seulement ceux qu'il a).
`badges.js` (pur, testé) : la liste (nom, phrase, seuils) et le mur. Quatre niveaux pour tous : Bronze, Argent, Or, Légende. `preuves.js` (pur, testé) : pour chacun, ce qui a compté et quand chaque niveau est tombé, depuis les matchs, records, titres, olympiades et palmarès déjà chargés, et les « gestes » de la personne (paris, annonces, mots, concours, tournois : `chargerGestes`, noyau/base-moi.js). Rien n'est en base : un match annulé reprend son badge.
`gagnes.js` : ce qu'une personne a gagné dans un groupe (titres, saisons, olympiades, records tenus), et ses objectifs de l'année (ceux d'un pote : seulement ceux qu'il partage ici). `MurBadges` : les gagnés, puis ceux qui manquent sur demande. `DetailBadge` : les niveaux datés et les matchs ou marques comptés ; seuls ceux du groupe ouvert s'ouvrent.
Ajouter un badge : une ligne dans la liste, sa preuve, un test.
Limite : les 1000 derniers matchs.
