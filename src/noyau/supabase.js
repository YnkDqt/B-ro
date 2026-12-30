import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const cle = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Vrai si les deux variables d'environnement sont présentes. */
export const configurationOk = Boolean(url && cle)

/**
 * Client unique de l'application. La session est gardée dans localStorage
 * (exception autorisée n° 2), rien d'autre.
 */
export const supabase = configurationOk
  ? createClient(url, cle, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'bro-session' },
    })
  : null

/** Appel d'une fonction SQL. */
export async function rpc(nom, args) {
  const { data, error } = await supabase.rpc(nom, args)
  return { data, erreur: error }
}
