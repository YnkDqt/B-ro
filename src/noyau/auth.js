import { useEffect, useState } from 'react'
import { toutOublier } from './brouillon.js'
import { supabase } from './supabase.js'
import { normaliserEmail } from './saisie.js'

export async function seConnecter(email, motDePasse) {
  const { error } = await supabase.auth.signInWithPassword({ email: normaliserEmail(email), password: motDePasse })
  return error
}

/**
 * Création de compte libre. « Confirm email » doit être désactivé dans Supabase (pas de SMTP) :
 * la session arrive alors tout de suite. Sinon on le signale.
 */
export async function creerCompte(email, motDePasse) {
  const { data, error } = await supabase.auth.signUp({ email: normaliserEmail(email), password: motDePasse })
  if (error) return error
  if (!data.session) return { code: 'email_not_confirmed' }
  return null
}

export async function changerMotDePasse(motDePasse) {
  const { error } = await supabase.auth.updateUser({ password: motDePasse })
  return error
}

/** Réglages qui suivent le compte d'un appareil à l'autre, sans table : { flechettes: { voix, public } }. */
export async function lirePreferences() {
  const { data } = await supabase.auth.getSession()
  return data.session?.user.user_metadata ?? {}
}

export async function enregistrerPreferences(changement) {
  const { error } = await supabase.auth.updateUser({ data: changement })
  return error
}

export function deconnecter() {
  toutOublier()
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
