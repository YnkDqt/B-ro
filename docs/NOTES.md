# B/ro : état actuel

_Mis à jour : 05/12/2026, fin de session 2 (socle)._

## Fait
- S1 : cadrage et maquette validée.
- S2 : projet Vite + React 18, palette deux thèmes, polices hébergées, atomes, coquille (barre du bas / rail à 768 px), écrans vides ; connexion par code e-mail (inscriptions fermées côté app), pseudo à la première connexion ; Profil avec thème, Contrôle de la base, essai de notification ; PWA (manifeste, icônes, service worker sans cache) ; ESLint, Vitest, GitHub Actions.
- SQL : `01_controle_base.sql`, `02_profils.sql`, `99_tests_rls.sql` (vert sur Postgres 16 local).

## En attente côté Ynk
- Exécuter 01 puis 02 dans Supabase (et 99 pour vérifier).
- Supabase Auth : désactiver les inscriptions publiques, s'inviter soi-même, modèle d'e-mail avec `{{ .Token }}`, SMTP Brevo ou Resend.
- Vercel : projet relié au dépôt, variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`, branche de production `main`.
- Domaine b-ro.fr.

## Points d'attention
- Dépôt GitHub public alors que les consignes le supposaient privé : aucun secret dedans, mais tout le code est lisible.
- Docs 01 à 04 (cahier, charte, modèle, retours) absents du dépôt : palette reprise de la maquette ; or clair (`--gold` #8A5A00) choisi par moi, à valider.
- Profils visibles par leur seul propriétaire tant que les groupes n'existent pas (S3 élargit par appartenance).

## Prochaine étape
S3 : groupes, joueurs, invitations, RLS par appartenance, tests à 4 comptes.
