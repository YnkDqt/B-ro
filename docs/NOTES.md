# B/ro : état actuel

_Mis à jour : 30/12/2026, refonte de l'utilisabilité._

## Fait
- V1 du 05/12 : comptes, groupes, matchs confirmés, Elo en base, records avec preuve privée, soirées, défis, paris, gages, notifications push (vérifiées sur Android), export et suppression de compte.
- **Refonte du 30/12** (Ynk trouvait l'app peu utilisable), sur la maquette validée : https://claude.ai/artifact/3GzicGWajKd7rrVCXSmNEd
  - Quatre onglets et un bouton + : Accueil, Records, Classement, La bande. Défis et paris vivent dans l'Accueil et le +.
  - Potes sans compte : on écrit leurs noms, ils jouent tout de suite. Un lien à leur nom (ou « c'est moi » après un lien général) leur rend leur historique.
  - Records libres : nom, catégorie, unité, sens (le plus petit ou le plus grand gagne) ; idées toutes prêtes (course, muscles, jeux, bêtises).
  - Une couleur par personne. Notice « Comment on compte les points ? ».
  - Objectifs maison : bonus ajouté à la saison, une fois par saison, avec photo.
- SQL 01 à 13 + `99_tests_rls.sql` verts sur Postgres 16 local. App parcourue avec trois comptes d'essai contre cette base (390 et 1200 px, sombre et clair).
- Vercel : https://b-ro-psi.vercel.app (`dev` = production tant que `main` n'existe pas).

## En attente côté Ynk
- Coller `11_corrections.sql` si pas fait, `12_potes_records.sql`, `13_objectifs.sql`, puis `99_tests_rls.sql` (doit finir « tout est vert »), **avant** de fusionner la refonte dans `dev`.
- Essai sur son téléphone, puis inviter le cercle.

## Points d'attention
- Dépôt public ; docs 01 à 04 absents.
- Inscriptions ouvertes sans captcha : un inconnu ne voit rien sans lien d'invitation. Un membre retiré ne peut pas revenir par un lien.
- Un match, un record ou un pari sans autre inscrit concerné compte d'office (colonne `auto`) ; son auteur peut l'effacer.
- Défi : une seule cible. Preuves supprimées par l'API Storage seulement.
- iPhone pas testé. Toute table lue par une Edge Function doit avoir son `grant … to service_role`. Vérification JWT désactivée sur `notifier` (elle n'envoie que la file).

## Prochaine étape
Retours de Ynk après essai réel, essai iPhone par un membre, puis fusion vers `main` sur demande.
