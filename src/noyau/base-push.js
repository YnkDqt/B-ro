// Accès base : abonnements push de cet appareil. L'envoi se fait par l'Edge Function « notifier ».
import { supabase } from './supabase.js'

const rpc = async (nom, args) => {
  const { data, error } = await supabase.rpc(nom, args)
  return { data, erreur: error }
}

/** Clé publique VAPID ; si elle manque, appelle une fois la fonction « notifier » qui la crée. */
export async function clePubliquePush() {
  let { data, erreur } = await rpc('cle_publique_push')
  if (!erreur && !data) {
    await supabase.functions.invoke('notifier', { body: {} })
    ;({ data, erreur } = await rpc('cle_publique_push'))
  }
  return { cle: data ?? null, erreur }
}

export const enregistrerAbonnement = ({ endpoint, keys }) =>
  rpc('enregistrer_abonnement', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth })
export const retirerAbonnement = (endpoint) => rpc('retirer_abonnement', { p_endpoint: endpoint })
export const testerPush = () => rpc('tester_push')
