import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { normaliserEmail } from './saisie.js'

/**
 * Envoie un code à 6 chiffres. shouldCreateUser: false : personne ne peut créer
 * de compte depuis l'app (inscriptions fermées aussi côté serveur, entrée par invitation).
 */
export async function demanderCode(email) {
  const { error } = await supabase.auth.signInWithOtp({
    email: normaliserEmail(email),
    options: { shouldCreateUser: false },
  })
  return error
}

export async function verifierCode(email, code) {
  const { error } = await supabase.auth.verifyOtp({ email: normaliserEmail(email), token: code, type: 'email' })
  return error
}

export function deconnecter() {
  return supabase.auth.signOut()
}

/** Session courante : undefined tant qu'on ne sait pas, null si déconnecté. */
export function useSession() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    let actif = true
    supabase.auth.getSession().then(({ data }) => { if (actif) setSession(data.session) })
    const { data } = supabase.auth.onAuthStateChange((_evenement, s) => setSession(s))
    return () => { actif = false; data.subscription.unsubscribe() }
  }, [])
  return session
}
