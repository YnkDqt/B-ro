# B/ro : état actuel

_Mis à jour : 05/12/2026, fin des sessions 6 et 7._

## Fait
- S2 socle (vérifié en réel), S3 groupes et invitations, S4 saisie et confirmation, S5 Elo et classements.
- S6 : disciplines à la performance (temps : plus court gagne ; score : plus haut gagne), saisie avec photo (réduite à 1600 px, réencodée en JPEG, sans GPS), bucket privé `preuves` (dossier = groupe), confirmation par un autre membre, Mur des records (en cours, détenteurs précédents, records détenus, champions de saison). Record = confirmé + preuve ; ex æquo : le premier saisi garde le record.
- S7 : soirées (résultats rattachés, bilan victoires et Elo), suppression de compte (preuves effacées par l'API Storage, groupes transmis au membre le plus ancien ou supprimés, « Ancien membre » dans l'historique).
- Ex æquo partout (décision 14) : format « chacun pour soi » de 2 à 8 joueurs, places libres.
- SQL 01 à 07 + `99_tests_rls.sql` verts sur Postgres 16 local (4 comptes, stockage imité). 01 à 05 exécutés par Ynk.
- Vercel : https://b-ro-psi.vercel.app (`dev` = production tant que `main` n'existe pas).

## En attente côté Ynk
- Coller 06, 07 puis 99.
- Test à deux comptes (S7), puis inviter le cercle.

## Points d'attention
- Dépôt public ; docs 01 à 04 absents (palette de la maquette, or clair choisi par Claude).
- Inscriptions ouvertes : un inconnu ne voit rien sans lien d'invitation. Pas de captcha.
- Un membre retiré ne peut pas revenir par un lien.
- Saisie par équipes limitée à 2 équipes (2 contre 2 contre 2 non prévu à l'écran).
- Performances : pas de correction (annuler et ressaisir), pas d'Elo (« mêlée à la performance » à écrire).
- Pas de relances ni de notifications serveur (S9).

## Prochaine étape
S8 : paris, gages, défis à distance.
