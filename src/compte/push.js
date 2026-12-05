// Outils du push côté appareil. Pur et testé.

/** Clé VAPID en base64url → octets, pour pushManager.subscribe. */
export function base64urlVersOctets(texte) {
  const base64 = texte.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (texte.length % 4)) % 4)
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

/** Ce qui empêche le push sur cet appareil, ou null. */
export function obstaclePush({ serviceWorker, notification, pushManager, installee }) {
  if (!serviceWorker) return 'Ce navigateur ne gère pas les notifications.'
  if (!notification || !pushManager) {
    return installee ? 'Notifications indisponibles sur ce téléphone (iOS 16.4 minimum).' : 'Sur iPhone : ajoute d’abord B/ro à l’écran d’accueil, puis ouvre-la depuis l’icône.'
  }
  return null
}
