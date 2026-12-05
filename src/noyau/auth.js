import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { normaliserEmail } from './saisie.js'

// jeton : vérification anti-robot (Turnstile), exigée par Supabase quand la protection CAPTCHA est active.
export async function seConnecter(email, motDePasse, jeton) {
  const { error } = await supabase.auth.signInWithPassword({
    email: normaliserEmail(email), password: motDePasse, options: { captchaToken: jeton ?? undefined },
  })
  return error
}

/**
 * Création de compte libre. « Confirm email » doit être désactivé dans Supabase (pas de SMTP) :
 * la session arrive alors tout de suite. Sinon on le signale.
 */
export async function creerCompte(email, motDePasse, jeton) {
  const { data, error } = await supabase.auth.signUp({
    email: normaliserEmail(email), password: motDePasse, options: { captchaToken: jeton ?? undefined },
  })
  if (error) return error
  if (!data.session) return { code: 'email_not_confirmed' }
  return null
}

export async function changerMotDePasse(motDePasse) {
  const { error } = await supabase.auth.updateUser({ password: motDePasse })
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
