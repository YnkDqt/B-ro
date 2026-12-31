# defis
Défis à distance : `PageDefi` (lancer), `CarteDefi` (répondre, noter, annuler).
- Record : battre une marque (vide = meilleure marque confirmée de l'auteur), dans le sens du record. Match : le premier résultat confirmé entre les deux décide.
- Un pote sans compte ne peut pas répondre : le défi démarre tout de suite. L'état est calculé en base (`etat_defi`). Règles dans `src/paris/regles.js`.
- « Toute la bande » (`lancer_defi_bande`) crée un défi par personne ; `defisAMontrer` les réunit en une carte (`CarteDefiBande`), sauf pour la personne défiée, qui voit le sien.
