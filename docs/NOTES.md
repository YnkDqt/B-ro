# B/ro : état actuel

_Mis à jour : 05/12/2026, fin des sessions 3 à 5._

## Fait
- S1 : cadrage et maquette validée.
- S2 : socle (Vite + React 18, deux thèmes, polices hébergées, coquille, connexion e-mail + mot de passe, Profil, Contrôle de la base, PWA, CI). Vérifié en réel par Ynk.
- S3 : groupes, membres, joueurs, invitations par lien, page du groupe. RLS par appartenance (`est_membre`), écritures par fonctions SQL.
- S4 : disciplines (Babyfoot en 10, Ping-pong, Fléchettes créées d'office), saisie rapide, confirmation par un adversaire, contestation, correction (retour en attente), annulation, `change_log`.
- S5 : Elo en base (K 32, départ 1000, moyenne d'équipe, Elo des paires par clé de camp, 3 camps et plus, égalité), classements par discipline, général de saison, Fil complet.
- SQL : 01 à 05 + `99_tests_rls.sql` (4 comptes : propriétaire, membre, étranger, retiré) verts sur Postgres 16 local. Outil : `supabase/admin/reinitialiser_mot_de_passe.sql`.
- Vercel : projet `b-ro`, alias https://b-ro-psi.vercel.app. Tant que `main` n'existe pas, `dev` est la production.

## En attente côté Ynk
- Coller 03, 04, 05 puis 99 dans Supabase.
- Variables Vercel aussi en Preview.

## Points d'attention
- Dépôt GitHub public : aucun secret dedans, mais tout le code est lisible.
- Docs 01 à 04 absents du dépôt : palette reprise de la maquette, or clair (#8A5A00) choisi par Claude.
- Inscriptions ouvertes : un inconnu peut créer un compte mais ne voit rien sans lien d'invitation.
- Un membre retiré ne peut pas revenir par un lien (pas encore de réintégration).
- Saisie limitée à 2 équipes dans l'écran ; la base accepte jusqu'à 8 camps.
- Résultats en attente : pas encore de relances (S9).

## Prochaine étape
S6 : preuves (bucket privé, image réduite et réencodée), performances, records, Mur des records.
