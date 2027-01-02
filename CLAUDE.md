# B/ro : consignes pour Claude Code

Application web pour se défier entre amis (sport, jeux, babyfoot, arcade, paris), classements Elo, records avec preuve. Affichage : **B/ro**. Identifiant technique : `bro`. Un seul développeur humain : Ynk.

## Au début de chaque session
1. Lire `docs/NOTES.md` (état actuel, prime sur tout le reste), puis les documents utiles dans `docs/` : `01-cahier-des-charges.md`, `02-charte-graphique.md`, `03-modele-donnees-securite.md`, `04-retours-david.md`, `BACKLOG.md`.
2. Ordre de priorité en cas de conflit : `NOTES.md` > décisions ci-dessous > cahier, charte, modèle > retours de David.
3. Lire le code existant avant toute modification. Ne rien inventer.

## Façon de travailler
- Français, tutoiement, direct, honnête. Anticiper les problèmes.
- Demande ambiguë : UNE question claire. Meilleure approche en vue : le dire.
- Gros blocs cohérents, réfléchis en amont. Modifications ciblées sauf si plus de 5 zones liées. Vérifier après chaque modification.
- Une logique partagée = un seul helper. Logique métier (scores, Elo, classements, droits) dans des modules purs et testés.
- Pas de code mort, pas de réglage inutile. Demander l'autorisation avant de déplacer ou découper des fichiers. Découper tôt (alerte à 400 lignes).
- Chaque écran vérifié à 390 px et 1200 px, thèmes clair et sombre. Dire clairement ce qui n'a pas été testé en réel.
- Fin de réponse : liste courte de ce qui a changé, commande Git, SQL prêt à coller dans l'ordre si Supabase est touché, puis **toutes les améliorations repérées** en liste numérotée (une ligne, effort petit/moyen/gros, recommandation). Ynk répond par numéros ; les non retenues vont dans `BACKLOG.md`.
- Fin de chantier important : mettre à jour `docs/NOTES.md` (remplacer et condenser, jamais empiler) sans demander. Un seul NOTES.md, un seul BACKLOG.md.
- Jetons limités (fenêtre de 5 h) : gros chantier = sessions numérotées, 1 à 2 agents au plus, arrêt net en fin de session avec ce qui est vert commité.

## Stack
React 18 (hooks) + Vite. Supabase (Auth, Postgres + RLS, Storage, Edge Functions Deno/TS, pg_cron). GitHub puis Vercel. PWA installable.
Interdits : Tailwind, Bootstrap, MUI, React Router (navigation par état). Pas de `localStorage` pour les données ; exceptions : préférence de thème, session Supabase, dernière page ouverte (sans nom ni donnée), saisie pas encore enregistrée (effacée après).
Dossiers : `src/annee`, `src/badges`, `src/bilan`, `src/entrainement`, `src/noyau` (client Supabase, auth, accès base centralisé), `src/ui` (atomes, palette, styles globaux), `src/defis`, `src/resultats`, `src/classements`, `src/records`, `src/paris`, `src/objectifs`, `src/jeux`, `src/parties`, `src/reglages`, `src/groupes`, `src/compte`, `src/journal`, `src/moi`, `src/titres`, `src/partage`, `src/tournois`, `src/olympiades`, `src/concours`, `src/pronos`, `src/palmares`, `src/saisons`, `src/pages`, chacun avec un `LISEZMOI.md`.
Atomes : Btn, Card, PageTitle, Field, Empty, Tuile, Choix, Question, Erreur, Modal, ConfirmDialog ; personnes : Jeton, Puces, Duel. CRUD = Empty + Modal + ConfirmDialog.
GitHub Actions à chaque push : `npm run lint`, `npm test`, `npm run build`. Un test en échec sort avec un code d'erreur.

## Design
Voir `docs/02-charte-graphique.md`. Couleurs et espacements uniquement par variables CSS. Mobile-first, barre d'onglets en bas, bascule à 768 px, pas d'emojis décoratifs.
Ajout à la charte : `--line-strong` (sombre #716BA6, clair #85809F) pour les bordures de champs et boutons secondaires (≥ 3:1). Texte ≥ 4,5:1.
Polices **hébergées dans l'app** (paquets `@fontsource/barlow` et `@fontsource/barlow-condensed`), pas de Google Fonts.
Maquette validée le 01/01/2027 (remplace les précédentes) : https://claude.ai/artifact/G3a9BM2WbK6B7gNgN46RZQ
- La barre orange du logo sépare deux adversaires ; chaque personne a sa couleur (`styleJoueur`). Gros chiffres, phrases courtes qui chambrent.
- Téléphone : barre en bas : Accueil, Journal, **+** (central), Records, Jeux. Classement par l'accueil. En haut : logo, nom du groupe (ouvre la bande), Réglages, profil. Accueil en trois blocs : on t'attend, dernières nouvelles, toi dans le groupe. Le + ouvre partie, record, défi, pari. Une partie se compte en plein écran.
- Ordinateur : rail latéral gauche (logo, nom du groupe, bouton +, mêmes entrées et Classement, profil en bas).
- Noter un match : jeu, qui a gagné, contre qui, score facultatif, Enregistrer. Objectif : moins de 15 secondes.
- Mur des records : par catégorie libre, records à prendre compris ; une fiche par record (historique, objectifs).

## Git et déploiement
- `main` (production), `dev` (travail, prévisualisation). Jamais de commit direct sur `main`. Fusion seulement sur demande : `git checkout main && git merge dev && git push && git checkout dev`.
- Livraison : `git add . && git commit -m "description courte en minuscules" && git push`. Un seul push par bloc (limite de déploiements Vercel).
- **Vercel Hobby + dépôt privé : l'auteur du commit doit être le propriétaire du compte.** Si un déploiement est « blocked », vérifier l'e-mail Git et la ligne `Co-Authored-By` : désactiver l'attribution automatique de Claude Code (réglage `includeCoAuthoredBy: false`) avant d'aller plus loin.
- Front : uniquement `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Aucun secret dans le dépôt, jamais la clé secrète. Export JSON et sauvegardes hors Git.

## Supabase : règles
- Fournir le SQL complet, numéroté (`01_…sql`), prêt à coller ; Ynk confirme l'exécution. Edge Functions : fichier complet + procédure de déploiement (demander sa méthode à la première).
- RLS sur toutes les tables, **par appartenance au groupe**, jamais « user_id = auth.uid() » partout. Testée avec 4 faux comptes (propriétaire, membre, étranger, membre retiré) dans `99_tests_rls.sql`, joués d'abord sur Postgres local.
- Fonctions sensibles : SECURITY DEFINER, `search_path` explicite, EXECUTE retiré à `anon` et `public`, puis testé. `gen_random_bytes` indisponible avec un `search_path` restreint.
- Scores, Elo et classements calculés côté base, jamais par le client. Jamais « insérer puis supprimer » : upsert sur clé fonctionnelle.
- Toute modification d'un résultat tracée dans `change_log` (qui, avant, après), visible du groupe.
- Écran « Contrôle de la base » dans le Profil, qui signale un fichier SQL non exécuté.

## Sécurité et vie privée (non négociable)
Données minimales : e-mail, pseudo, avatar facultatif. Preuves : bucket privé, visibles du groupe seul, image réduite (1600 px) et réencodée avant envoi (supprime le GPS), effaçables par leur auteur, suppression par l'API Storage. Adultes uniquement, pas d'argent (gages et défis). Aucun partage public, aucun contenu dans les logs, export et suppression de compte possibles. Avant d'ouvrir au-delà du cercle : RGPD, modération, signalement.
Pas de connecteur MCP ni d'IA en V1.

## Décisions déjà prises (réponses de Ynk, 05/12/2026)
1. Un record ne rapporte aucun point au général ; un compteur de records détenus à côté.
2. Résultat non confirmé : reste en attente, avec relances. Exception (30/12/2026) : si aucun adversaire n'a de compte, il compte tout de suite.
3. Jeux coopératifs : pas en V1.
4. Potes sans compte (30/12/2026) : n'importe quel membre écrit leur nom, ils jouent tout de suite ; un lien à leur nom leur rend l'historique à l'inscription. Départ ou suppression de compte : le joueur devient « Ancien membre », l'historique reste.
5. Domaine : `b-ro.fr` (disponible au 30/11/2026, à acheter par Ynk).
6. Connexion (révisée le 05/12/2026) : e-mail + mot de passe, sans SMTP. Chacun crée son compte dans l'app (inscriptions ouvertes, « Confirm email » désactivé dans Supabase) ; les données restent protégées par l'appartenance au groupe. Mot de passe oublié : Ynk le remet avec `supabase/admin/reinitialiser_mot_de_passe.sql`, la personne le change dans Profil. Code par e-mail et SMTP abandonnés.
7. Babyfoot : score des perdants facultatif, sans effet sur l'Elo.
8. Général de saison : somme des variations Elo + objectifs réussis, classé à partir de 3 matchs ou objectifs. Saison = un an par défaut (révisé le 01/01/2027, c'était un trimestre) ; le groupe peut choisir trois mois ou sans fin.
9. Corriger un résultat confirmé : un participant propose, retour en attente, nouvelle confirmation.
10. `localStorage` : session Supabase = 2e exception ; dernière page ouverte = 3e (01/01/2027), gardée une heure pour y revenir ; saisie ou points de partie pas encore enregistrés = 4e (02/01/2027), 24 h, effacés une fois en base et à la déconnexion.
11. Clé : `VITE_SUPABASE_PUBLISHABLE_KEY` (les clés anon / service_role sont dépréciées d'ici fin 2026).
12. Ordinateur : rail latéral. 13. Polices hébergées.
14. Ex æquo (05/12/2026) : dans tous les jeux, jeux de société compris (Monopoly…), plusieurs joueurs peuvent finir à la même place, y compris premiers (partie longue, victoire partagée). Saisie « chacun pour soi » avec places libres ; rangs de compétition (1, 1, 3) ; Elo : 0,5 entre ex æquo.
15. Objectifs maison (30/12/2026) : « 10 km en 50:00 ou moins = 30 points », bonus de saison, une fois par saison et par personne, avec photo ; le calcul des matchs ne change pas.
16. Records libres (30/12/2026) : le groupe choisit nom, catégorie, unité et sens. Chacun choisit sa couleur.
17. Compteurs (30/12/2026) : compter une partie dans l'app et lire les règles sans la quitter, pour tous les jeux ; le résultat suit le même chemin qu'un match noté à la main. Tout ce qui se paramètre est dans la page Réglages.
18. Fléchettes saisies une par une, visibles en direct (30/12/2026).
19. Plusieurs groupes (30/12/2026) : chacun a son accueil, son journal, ses records et son classement ; son nom reste affiché sous le logo. On archive un groupe (lecture seule) et on le refait par année ou par séjour. L'accueil raconte la vie du groupe (journal).
20. Espace « Moi » (30/12/2026) : records perso, progression et chiffres, tous groupes réunis, ouvert par le profil. En rejoignant un groupe, on y apporte ses records d'un geste (choisis par la personne, à confirmer comme les autres).
21. Objectifs perso de l'année (31/12/2026) : battre une marque, cumuler un total ou le faire une fois ; chacun choisit s'il le partage avec le groupe, qui suit alors son avancement. Aucun point au classement (les « objectifs à points » de la décision 15 restent à part).
22. Mots et bilan (31/12/2026) : on encourage ou on chambre sur un objectif partagé, visible du groupe seul, 5 mots par jour au plus ; seul le propriétaire remet un membre retiré ; l'espace d'un pote ne montre que le groupe commun ; les séances de fléchettes en solo restent privées et sans points.
23. Refus (31/12/2026) : quand un pote refuse une marque, elle ne prend pas le record du groupe, mais reste dans les records perso de la personne. Elle peut la garder pour elle (01/01/2027) : le groupe ne la voit plus.
24. Profils (01/01/2027) : avant de dire « c'est moi », on voit ce que le profil contient ; un seul profil repris par compte et par groupe ; seul qui a créé le groupe peut séparer un compte d'un profil pris par erreur.
25. Un record perso n'attend personne ; seul le record du groupe se valide. On coche les groupes où il va (01/01/2027).
26. Jeux (01/01/2027) : une grande bibliothèque par thèmes (Cartes et société en premier, puis Au bar, Dehors, Concours, Raquettes, Console, En ligne), beaucoup de jeux visibles à la fois pour se laisser tenter.
27. Ambiance (01/01/2027) : on annonce « Je vais le battre » avec une date limite ; l'enjeu d'une partie se choisit avant (chambres, addition, gage surprise dans la liste du groupe), sans argent géré par l'app ; une image à partager part du téléphone de la personne, sans la photo par défaut, jamais de lien public.
28. Titres (01/01/2027) : champion du monde par jeu, façon ceinture (il passe à qui bat le tenant), co-champions à égalité, sans effet sur les points.
29. Tournois (01/01/2027) : seul ou en équipes ; tableau, championnat, ou championnat puis tableau ; tirage au hasard ou selon le classement. Ses matchs comptent comme les autres.
30. Longues parties (01/01/2027) : on met en pause avec un mot et des photos du plateau, visibles du groupe seul, et on reprend plus tard.
31. Solo et paris longs (01/01/2027) : « M'entraîner en solo » propose d'abord un jeu, puis un exercice. Un pari peut durer jusqu'à 50 ans : on répond pendant un mois, puis c'est scellé ; rappels chaque année ou chaque mois selon la durée, une semaine avant et le jour J. Il se fait avec tout le groupe ou seulement avec quelques potes, et peut avoir commencé des années avant d'être noté.
32. Olympiades (01/01/2027) : plusieurs épreuves sur un week-end, programme modifiable en cours par tous ; classement individuel et par équipe (10, 6, 4, 3, 2, 1, doublés au besoin). Une épreuve qui est un jeu de l'app compte aussi au classement de l'année ; une épreuve inventée seulement dans l'olympiade. Coupe de l'année = somme des olympiades, à part.
33. Concours (01/01/2027) : un animateur prépare, chacun répond sur son téléphone, l'animateur donne les points (Faux, Presque, Juste, ou à voix haute). Activité seule, match au classement, ou épreuve. Il ne joue pas et reste seul à voir les réponses avant de les révéler ; son verdict compte tout de suite. Qui anime une épreuve d'olympiade y gagne sa propre moyenne, sans réglage.
34. Pronos foot (01/01/2027) : une saison par an, pronos secrets jusqu'à une date limite, puis tout se révèle. Champion 5, bonne place 3, une place d'écart 2, deux places 1 ; vision 1 (un gros coup x4 et un plat du pied x2 au plus par championnat) ; crack 2. Gagne qui remporte le plus de championnats, puis le plus de points ; à part du classement des matchs. Des années passées, on ne garde que le classement.
35. Années passées (01/01/2027) : pour n'importe quel jeu, on note qui jouait et qui a gagné, même sans le reste du classement ; une place inconnue reste vide, jamais un zéro inventé. C'est l'histoire du groupe : aucun effet sur les points ni sur les titres.
36. Saisons en cours (01/01/2027) : on lance la saison de n'importe quel jeu (qui joue, fin et rappel si on veut, une seule à la fois) ; elle s'affiche dans « En cours », sur l'accueil et en haut de Jeux, avec les parties, tournois, olympiades, concours et pronos. Son classement final compte comme un match pour un jeu joué ailleurs, sinon il entre seulement au palmarès.
37. Badges (02/01/2027) : un mur sur le profil, à quatre niveaux (Bronze, Argent, Or, Légende), calculé depuis ce qui est déjà noté ; aucun effet sur les points.
38. Chambrage (02/01/2027) : on écrit ce qu'on veut sur un match ou une marque, 5 mots par jour au même endroit, lisible du groupe seul, effaçable par la personne visée. Qui perd un record ou un titre est prévenu, avec « Revanche ».

À intégrer au modèle (phase 1) : table `camps` (rang, score) ; Elo des paires par clé de camp ; règles Elo à écrire pour défi, mêlée à la performance, 3 camps ou plus, ex æquo (départage par date de saisie) ; une performance sans preuve n'est jamais un record ; l'historique des records se calcule depuis les performances avec preuve, sans table de saisie.

## Plan V1
S1 cadrage et maquette (fait) · S2 socle (fait) · S3 groupes, joueurs, invitations, RLS et tests · S4 disciplines, saisie, confirmation, contestation · S5 Elo, classements, Fil · S6 preuves, records, Mur des records · S7 soirée, suppression de compte, test à deux comptes, puis Ynk invite son cercle (S3 à S8 faites le 05/12/2026) · S8 paris, gages, défis à distance · **S9 notifications et export (faits), finitions**.

## Session 2 : socle (faite)
But : Ynk se connecte depuis son téléphone sur une page déployée.
1. Projet Vite + React, dossiers et `LISEZMOI.md`, atomes, variables CSS de la charte (deux thèmes), polices hébergées, navigation par état, coquille (barre en bas / rail), écrans vides.
2. Client Supabase centralisé dans `src/noyau`, auth par e-mail + mot de passe, gestion de la session, écran « Contrôle de la base ».
3. ESLint, tests (Vitest), GitHub Actions (lint, test, build).
4. PWA : manifeste, icônes, installation ; **essai précoce des notifications push sur iPhone** (installé sur l'écran d'accueil).
5. SQL numéroté : `profils` et ce qu'il faut pour la connexion. Le reste du modèle arrive en S3.
6. Liste de ce qui n'a pas pu être testé en réel.
Fait le 05/12/2026 (voir `docs/NOTES.md`).
