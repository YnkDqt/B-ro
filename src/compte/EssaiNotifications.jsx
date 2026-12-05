import { useState } from 'react'
import { Btn, Card } from '../ui/atomes.jsx'

const estInstallee = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

function diagnostic() {
  if (!('serviceWorker' in navigator)) return 'Service worker indisponible sur ce navigateur.'
  if (!('Notification' in window)) {
    return estInstallee() ? 'Notifications indisponibles (iOS 16.4 minimum).' : 'Sur iPhone : ajoute d’abord B/ro à l’écran d’accueil, puis ouvre-la depuis l’icône.'
  }
  return null
}

/**
 * Essai précoce (session 2) : permission + notification affichée par le service worker.
 * Le vrai push serveur (clés VAPID, Edge Function) arrive avec les notifications (S9).
 */
export function EssaiNotifications() {
  const [message, setMessage] = useState(null)
  const bloquant = diagnostic()

  async function essayer() {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return setMessage('Permission refusée. Elle se rétablit dans les réglages du téléphone.')
    const reg = await navigator.serviceWorker.ready
    await reg.showNotification('B/ro', { body: 'Les notifications fonctionnent.', icon: '/icones/icone-192.png', tag: 'essai' })
    setMessage(`Notification envoyée. Push serveur possible : ${'PushManager' in window ? 'oui' : 'non'}.`)
  }

  return (
    <Card titre="Notifications (essai)">
      <p className="discret">{bloquant ?? 'Vérifie que ce téléphone peut afficher les notifications de B/ro.'}</p>
      {!bloquant && <Btn onClick={essayer}>Tester une notification</Btn>}
      {message && <p>{message}</p>}
    </Card>
  )
}
