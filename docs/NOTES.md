# B/ro : état actuel

_Mis à jour : 05/12/2026, fin des sessions 8 et 9._

## Fait
- S2 à S7 : socle, groupes et invitations, saisie et confirmation, Elo et classements, performances et preuves privées, Mur des records, soirées, suppression de compte. Ex æquo partout (décision 14).
- S8 : paris (2 à 6 réponses, choix modifiable jusqu'à l'échéance, réponse proposée par un membre et confirmée par un autre, contestation = pari rouvert), défis à distance (performance : battre une valeur, par défaut le meilleur confirmé de l'auteur ; match : le premier résultat confirmé entre les deux décide), gages (texte libre, jamais d'argent ; un autre membre que le débiteur les marque « Fait »). États et gages calculés en base (`etat_defi`, `v_defis`, `v_gages`).
- S9 (partie 1) : pastilles « à toi de jouer » sur Fil et Paris & défis + badge de l'icône (`mes_actions`), export JSON de mes données dans le Profil (`exporter_mes_donnees`, photos exclues).
- S9 (partie 2) : push serveur. Abonnements par appareil (Profil > Notifications), file `notifications` remplie par déclencheurs (résultat à confirmer, performance, défi, pari, réponse de pari), envoyée par l'Edge Function `notifier` (appelée par la base via pg_net), relance chaque soir à 18 h UTC (pg_cron) de ce qui attend depuis plus d'un jour. Procédure : `supabase/functions/notifier/LISEZMOI.md`.
- SQL 01 à 10 + `99_tests_rls.sql` verts sur Postgres 16 local (pg_net imité). 01 à 09 et 99 exécutés et verts chez Ynk.
- Vercel : https://b-ro-psi.vercel.app (`dev` = production tant que `main` n'existe pas).

## En attente côté Ynk
- Déployer le push : 10, la fonction `notifier`, la ligne d'adresse, puis 99 ; activer sur son iPhone.
- Test à deux comptes, puis inviter le cercle.

## Points d'attention
- Dépôt public ; docs 01 à 04 absents (palette de la maquette, or clair choisi par Claude).
- Inscriptions ouvertes sans captcha : un inconnu ne voit rien sans lien d'invitation.
- Un membre retiré ne peut pas revenir par un lien. Saisie par équipes limitée à 2 équipes.
- Performances : pas de correction ni d'Elo. Défi : une seule cible (pas « tout le groupe »).
- Supabase interdit d'effacer un fichier en SQL : suppression des preuves par l'API Storage seulement (imitée en local).
- Push : jamais testé sur un vrai téléphone ni sur le vrai Supabase. Vérification JWT désactivée sur `notifier` (sans risque : elle n'envoie que la file). Les pastilles se mettent à jour à l'ouverture de l'app.

## Prochaine étape
Essai du push en réel, puis finitions retenues par Ynk (améliorations numérotées), puis fusion vers `main` sur demande.
