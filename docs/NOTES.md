# B/ro : état actuel

_Mis à jour : 05/12/2026, après l'audit avant production._

## Fait
- S2 à S7 : socle, groupes et invitations, saisie et confirmation, Elo et classements, performances et preuves privées, Mur des records, soirées, suppression de compte. Ex æquo partout (décision 14).
- S8 : paris (2 à 6 réponses, choix modifiable jusqu'à l'échéance, réponse proposée par un membre et confirmée par un autre, contestation = pari rouvert), défis à distance (performance : battre une valeur, par défaut le meilleur confirmé de l'auteur ; match : le premier résultat confirmé entre les deux décide), gages (texte libre, jamais d'argent ; un autre membre que le débiteur les marque « Fait »). États et gages calculés en base (`etat_defi`, `v_defis`, `v_gages`).
- S9 (partie 1) : pastilles « à toi de jouer » sur Fil et Paris & défis + badge de l'icône (`mes_actions`), export JSON de mes données dans le Profil (`exporter_mes_donnees`, photos exclues).
- S9 (partie 2) : push serveur. Abonnements par appareil (Profil > Notifications), file `notifications` remplie par déclencheurs (résultat à confirmer, performance, défi, pari, réponse de pari), envoyée par l'Edge Function `notifier` (appelée par la base via pg_net), relance chaque soir à 18 h UTC (pg_cron) de ce qui attend depuis plus d'un jour. Procédure : `supabase/functions/notifier/LISEZMOI.md`.
- Finitions : bouton retour du téléphone (historique à deux niveaux : retour = Fil, puis sortie). Anti-robot (captcha) écarté par Ynk : usage entre amis (BACKLOG).
- SQL 01 à 11 + `99_tests_rls.sql` verts sur Postgres 16 local (pg_net imité). 01 à 10 et 99 exécutés chez Ynk. Push vérifié en réel sur Android (Chrome) le 05/12 : notification d'essai reçue.
- Audit du 05/12 (cas réels joués sur Postgres local + écrans 390/1200 px, 2 thèmes, avec un faux Supabase local) : 2 bugs corrigés dans `11_corrections.sql` (correction qui ignorait le changement de discipline ; bilan de soirée qui comptait un nul ou une 2e place comme victoire). Manques fonctionnels proposés à Ynk, en attente de son tri.
- Vercel : https://b-ro-psi.vercel.app (`dev` = production tant que `main` n'existe pas).

## En attente côté Ynk
- Coller `11_corrections.sql`, puis recoller `99_tests_rls.sql` (doit finir « tout est vert »).
- Test à deux comptes, puis inviter le cercle.

## Points d'attention
- Dépôt public ; docs 01 à 04 absents (palette de la maquette, or clair choisi par Claude).
- Inscriptions ouvertes sans captcha (choix de Ynk) : un inconnu ne voit rien sans lien d'invitation.
- Un membre retiré ne peut pas revenir par un lien. Saisie par équipes limitée à 2 équipes.
- Performances : pas de correction ni d'Elo. Défi : une seule cible (pas « tout le groupe »).
- Supabase interdit d'effacer un fichier en SQL : suppression des preuves par l'API Storage seulement (imitée en local).
- Push : vérifié sur Android ; iPhone pas testé (Ynk n'en a pas : à faire par un membre du cercle). Le projet Supabase ne donne pas l'accès automatique aux nouvelles tables : toute table lue par une Edge Function doit avoir son `grant … to service_role`. Vérification JWT désactivée sur `notifier` (sans risque : elle n'envoie que la file). Les pastilles se mettent à jour à l'ouverture de l'app.

## Prochaine étape
V1 fonctionnelle. Améliorations restantes à trier par Ynk (1 à 5 et 8 à 12), essai iPhone par un membre, puis fusion vers `main` sur demande.
