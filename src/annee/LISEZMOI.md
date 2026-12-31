# annee
Objectifs perso de l'année (16_objectifs_perso.sql) : battre une marque, cumuler un total, ou le faire une fois. Aucun point au classement : ne pas confondre avec `objectifs/` (objectifs à points, communs au groupe, par saison).
`PageAnnee` : les miens et ceux que la bande partage. `PageFixer` : en créer un. `DetailAnnuel` : avancer, partager, abandonner. `CarteAnnuel` : phrase, barre, texte. `ApercuAnnee` : accueil.
Chacun choisit les groupes qui voient son objectif ; ils voient aussi l'avancement, même si la marque vient d'un autre groupe, donc la meilleure valeur, jamais la performance ni sa photo.
La base calcule départ, actuel et date de réussite (`avancement_objectif`). `regles.js` (pur, testé) en fait la barre, le rythme et les phrases. Dès décembre, on prépare l'année suivante ; un total ne s'ajoute qu'une fois l'année commencée.
`Annuels` : la liste d'une personne ; on ouvre les siens pour avancer, ceux d'un pote pour les suivre (`CourbeAnnuel`) et laisser un mot (`Mots`, table `mots`, visible du groupe où il est écrit). `aRappeler` : le total oublié depuis 30 jours, montré sur l'accueil ; une notification part aussi le 1er du mois (`rappeler_objectifs`).
