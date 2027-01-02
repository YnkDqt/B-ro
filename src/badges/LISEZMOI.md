# badges
Le mur des badges, sur « Moi » (tous mes groupes) et chez un pote (groupe commun, seulement ceux qu'il a).
`badges.js` (pur, testé) : la liste (nom, phrase, paliers) et le mur. `preuves.js` (pur, testé) : pour chacun, ce qui a compté et quand chaque palier est tombé, depuis les matchs, records, titres, olympiades et palmarès déjà chargés. Rien n'est en base : un match annulé reprend son badge.
`gagnes.js` : ce qu'une personne a gagné dans un groupe (titres, saisons, olympiades). `MurBadges` : les gagnés, puis ceux qui manquent sur demande. `DetailBadge` : les paliers datés et les matchs ou marques comptés ; seuls ceux du groupe ouvert s'ouvrent.
Ajouter un badge : une ligne dans la liste, sa preuve, un test.
Limite : les 1000 derniers matchs.
