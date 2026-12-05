// Règles pures de saisie pour la connexion et le profil. Testées dans saisie.test.js.

const MOTIF_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normaliserEmail(texte) {
  return String(texte ?? '').trim().toLowerCase()
}

export function emailValide(texte) {
  return MOTIF_EMAIL.test(normaliserEmail(texte))
}

/** Garde les chiffres seulement (collage « 123 456 », etc.), 6 au plus. */
export function normaliserCode(texte) {
  return String(texte ?? '').replace(/\D/g, '').slice(0, 6)
}

export function codeComplet(texte) {
  return /^\d{6}$/.test(String(texte ?? ''))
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
  const statut = erreur?.status
  if (code === 'otp_expired') return 'Code expiré ou incorrect. Demande un nouveau code.'
  if (code === 'over_email_send_rate_limit' || statut === 429) return 'Trop de demandes. Attends une minute avant de réessayer.'
  if (code === 'otp_disabled' || code === 'signup_disabled' || code === 'user_not_found')
    return 'Cette adresse n’a pas encore été invitée.'
  return 'Ça n’a pas marché. Vérifie ta connexion et réessaie.'
}
