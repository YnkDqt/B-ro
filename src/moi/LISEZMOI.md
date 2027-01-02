# moi
Mon espace (`PageMoi`, ouvert par le profil) : records perso et chiffres, tous mes groupes réunis. Les réglages du profil restent dans `compte/Profil`.
`bilan.js` (pur, testé) : meilleure marque et progression par record, écart avec le record du groupe courant, matchs, série, victime et bête noire. Deux groupes parlent du même record s'il a le même nom, la même mesure et la même unité.
Une marque perso est toujours une performance notée dans un groupe : refusée par le groupe, elle reste un record perso ; effacée du groupe, elle disparaît d'ici aussi. `situation` dit ce qui lui manque (photo, confirmation) pour prendre le record.
`ApporterRecords` note mes marques dans un autre groupe, à leur vraie date, avec une copie de la photo si c'est moi qui l'ai prise ; elles suivent ensuite le chemin normal (confirmation). Jamais automatique : la personne choisit ce que le groupe verra. `ProposerRecords` le propose sur l'accueil d'un groupe rejoint depuis peu (sauf nouvelle édition).
`flechettes.js` (pur, testé) et `HistoriqueFlechettes` : moyenne par match, meilleur tour, 180, plus haute fin, au 501 et au 301, depuis les 200 dernières parties comptées dans l'app dont le match est confirmé. En équipe, seuls les tours de la personne comptent.
`useMoi.js` lit par `noyau/base-moi.js`. Limites : 1000 derniers matchs ; un groupe quitté n'est plus lisible, donc ses marques disparaissent d'ici.
`EspacePote` compare d'abord nos records côte à côte (`coteACote`), puis montre la même chose pour un pote (`Chiffres`, `DetailPerso`), dans le groupe courant seulement.
Les badges affichés ici et chez un pote viennent de `src/badges`.
