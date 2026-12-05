// Règles pures de saisie pour la connexion et le profil. Testées dans saisie.test.js.

const MOTIF_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normaliserEmail(texte) {
  return String(texte ?? '').trim().toLowerCase()
}

export function emailValide(texte) {
  return MOTIF_EMAIL.test(normaliserEmail(texte))
}

export const MDP_MIN = 8

/** Renvoie null si le mot de passe est acceptable, sinon le message à afficher. */
export function erreurMotDePasse(texte) {
  const m = String(texte ?? '')
  if (m.length < MDP_MIN) return `Au moins ${MDP_MIN} caractères.`
  if (m.length > 72) return '72 caractères au plus.'
  return null
}

export const PSEUDO_MIN = 2
export const PSEUDO_MAX = 24

export function normaliserPseudo(texte) {
  return String(texte ?? '').trim().replace(/\s+/g, ' ')
}

/** Renvoie null si le pseudo est valable, sinon le message à afficher. */
export function erreurPseudo(texte) {
  const p = normaliserPseudo(texte)
  if (p.length < PSEUDO_MIN) return `Au moins ${PSEUDO_MIN} caractères.`
  if (p.length > PSEUDO_MAX) return `${PSEUDO_MAX} caractères au plus.`
  return null
}

/** Message lisible pour les erreurs d'authentification Supabase. */
export function messageErreurAuth(erreur) {
  const code = erreur?.code ?? ''
  if (code === 'invalid_credentials') return 'E-mail ou mot de passe incorrect.'
  if (code === 'user_already_exists' || code === 'email_exists') return 'Un compte existe déjà avec cette adresse. Connecte-toi.'
  if (code === 'weak_password') return 'Mot de passe trop faible. Allonge-le.'
  if (code === 'email_not_confirmed') return 'Compte créé, mais Supabase demande une confirmation par e-mail : préviens Ynk.'
  if (code === 'captcha_failed') return 'Vérification anti-robot refusée. Refais-la puis réessaie.'
  if (code === 'signup_disabled') return 'Les inscriptions sont fermées pour le moment.'
  if (code === 'over_request_rate_limit' || erreur?.status === 429) return 'Trop de tentatives. Attends une minute avant de réessayer.'
  return 'Ça n’a pas marché. Vérifie ta connexion et réessaie.'
}
