import { useEffect, useState } from 'react'
import { clePubliquePush, enregistrerAbonnement, retirerAbonnement, testerPush } from '../noyau/base-push.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card } from '../ui/atomes.jsx'
import { base64urlVersOctets, obstaclePush } from './push.js'

const obstacle = obstaclePush({
  serviceWorker: 'serviceWorker' in navigator,
  notification: 'Notification' in window,
  pushManager: 'PushManager' in window,
  installee: window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true,
})

/** Push sur cet appareil : résultats à confirmer, défis, paris, relances du soir. */
export function Notifications() {
  const [abonnement, setAbonnement] = useState(undefined)
  const [message, setMessage] = useState(null)
  const [occupe, setOccupe] = useState(false)

  useEffect(() => {
    if (obstacle) return
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((s) => setAbonnement(s ?? null))
  }, [])

  async function activer() {
    setOccupe(true)
    setMessage(null)
    try {
      if (await Notification.requestPermission() !== 'granted') return setMessage('Permission refusée. Elle se rétablit dans les réglages du téléphone.')
      const { cle, erreur, diagnostic } = await clePubliquePush()
      if (erreur) return setMessage(messageErreur(erreur))
      if (!cle) return setMessage(`La fonction « notifier » ne répond pas correctement${diagnostic ? ` : ${diagnostic}` : '.'}`)
      const reg = await navigator.serviceWorker.ready
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64urlVersOctets(cle) })
      const { erreur: err } = await enregistrerAbonnement(s.toJSON())
      if (err) { await s.unsubscribe(); return setMessage(messageErreur(err)) }
      setAbonnement(s)
      setMessage('Activées sur cet appareil.')
    } catch {
      setMessage('Activation impossible sur cet appareil.')
    } finally {
      setOccupe(false)
    }
  }

  async function desactiver() {
    await retirerAbonnement(abonnement.endpoint)
    await abonnement.unsubscribe()
    setAbonnement(null)
    setMessage('Désactivées sur cet appareil.')
  }

  async function tester() {
    const { data, erreur } = await testerPush()
    setMessage(erreur ? messageErreur(erreur) : data ? 'Envoyée : elle arrive dans quelques secondes.' : 'Active d’abord les notifications.')
  }

  return (
    <Card titre="Notifications">
      <p className="discret">
        {obstacle ?? 'Un résultat à confirmer, un défi, un pari : B/ro te prévient. Une relance part le soir si un résultat attend depuis plus d’un jour.'}
      </p>
      {!obstacle && abonnement === null && <Btn variante="primaire" disabled={occupe} onClick={activer}>{occupe ? 'Activation…' : 'Activer sur cet appareil'}</Btn>}
      {!obstacle && abonnement && (
        <div className="rangee">
          <Btn onClick={tester}>Envoyer un essai</Btn>
          <Btn onClick={desactiver}>Désactiver</Btn>
        </div>
      )}
      {message && <p className="discret" role="status">{message}</p>}
    </Card>
  )
}
