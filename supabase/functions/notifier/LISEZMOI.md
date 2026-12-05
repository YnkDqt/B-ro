# notifier (Edge Function)
Envoie les notifications en file (`public.notifications`) aux appareils abonnés, puis les efface. Clés VAPID créées au premier appel et gardées dans `public.push_reglages` (illisible par l'app). Ne lit rien de la requête : un appel ne peut qu'envoyer ce qui attend déjà en base.

## Déploiement (tableau de bord Supabase, méthode choisie par Ynk)
1. SQL Editor : coller `supabase/sql/10_push.sql`, Run.
2. Edge Functions > Deploy a new function > Via Editor. Nom : `notifier`. Remplacer tout le code par `index.ts`, puis Deploy function.
3. Ouvrir la fonction `notifier`, onglet des détails : désactiver la vérification JWT (la base l'appelle sans jeton), enregistrer.
4. SQL Editor : `update public.push_reglages set fonction_url = 'https://<projet>.supabase.co/functions/v1/notifier' where id = 1;`
5. Mise à jour du code : rouvrir la fonction, coller la nouvelle version, Deploy.

Vérifié en local : chiffrement aes128gcm, en-tête VAPID, abonnement expiré (410) supprimé. Pas vérifié : le déploiement réel.
