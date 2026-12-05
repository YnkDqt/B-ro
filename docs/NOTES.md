# B/ro : état actuel

_Mis à jour : 05/12/2026, fin de session 2 (socle)._

## Fait
- S1 : cadrage et maquette validée.
- S2 : projet Vite + React 18, palette deux thèmes, polices hébergées, atomes, coquille (barre du bas / rail à 768 px), écrans vides ; connexion e-mail + mot de passe et création de compte libre, pseudo à la première connexion ; Profil avec pseudo, mot de passe, thème, Contrôle de la base, essai de notification ; PWA (manifeste, icônes, service worker sans cache) ; ESLint, Vitest, GitHub Actions.
- SQL : `01_controle_base.sql`, `02_profils.sql`, `99_tests_rls.sql` exécutés par Ynk dans Supabase (vert). Outil d'admin : `supabase/admin/reinitialiser_mot_de_passe.sql`.
- Vercel : projet `b-ro` relié, variables posées. Tant que `main` n'existe pas, `dev` est la production.

## En attente côté Ynk
- Supabase Auth : inscriptions ouvertes, « Confirm email » désactivé, mot de passe 8 caractères minimum.
- Variables Vercel aussi en Preview (pour le jour où `main` sera la production).
- Domaine b-ro.fr (facultatif).

## Points d'attention
- Dépôt GitHub public alors que les consignes le supposaient privé : aucun secret dedans, mais tout le code est lisible.
- Docs 01 à 04 (cahier, charte, modèle, retours) absents du dépôt : palette reprise de la maquette ; or clair (`--gold` #8A5A00) choisi par moi, à valider.
- Inscriptions ouvertes à tous : n'importe qui peut créer un compte, mais ne voit rien sans être membre d'un groupe (RLS en S3).
- Pas de récupération de mot de passe automatique (pas de SMTP).
- Profils visibles par leur seul propriétaire tant que les groupes n'existent pas (S3 élargit par appartenance).

## Prochaine étape
S3 : groupes, joueurs, invitations, RLS par appartenance, tests à 4 comptes.
