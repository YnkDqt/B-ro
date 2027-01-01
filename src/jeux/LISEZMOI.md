# jeux
Les 20 jeux que l'app connaît. `PageJeux` (la bibliothèque : chercher, filtrer par thème, choisir), `PageJeu` (compter, noter, règles), `Regles`, `ReglesMaison` (règles écrites par le groupe, `disciplines.regles`).
`catalogue.js` : jeux, thèmes et couleurs (`THEMES`, `parTheme`), autres noms ; `modeleDe` relie un jeu du groupe à sa fiche, même renommé (`disciplines.modele`). `compteurs.js` : façons de compter et options. `regles.js` : règles résumées avec nos mots, sources liées. Purs, testés par `catalogue.test.js`.
Ajouter un jeu : une ligne dans `catalogue.js`, ses règles dans `regles.js`, son compteur dans `compteurs.js` (sinon les compteurs libres servent). `jeuEnBase.js` crée le jeu au premier usage.
