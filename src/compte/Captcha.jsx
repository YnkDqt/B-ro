import { useEffect, useRef } from 'react'
import { CLE_SITE, chargerTurnstile } from '../noyau/captcha.js'


/**
 * Vérification anti-robot (Turnstile) avant connexion ou création de compte.
 * Un jeton ne sert qu'une fois : changer « tour » relance une vérification.
 */
export function Captcha({ tour, onJeton, onEchec }) {
  const zone = useRef(null)
  const rappels = useRef({ onJeton, onEchec })
  useEffect(() => { rappels.current = { onJeton, onEchec } })

  useEffect(() => {
    if (!CLE_SITE) return undefined
    let actif = true
    let id = null
    chargerTurnstile().then((turnstile) => {
      if (!actif || !zone.current) return
      id = turnstile.render(zone.current, {
        sitekey: CLE_SITE,
        language: 'fr',
        theme: document.documentElement.dataset.theme === 'clair' ? 'light' : 'dark',
        callback: (jeton) => rappels.current.onJeton(jeton),
        'expired-callback': () => rappels.current.onJeton(null),
        'error-callback': () => rappels.current.onJeton(null),
      })
    }).catch(() => rappels.current.onEchec())
    return () => {
      actif = false
      if (id !== null) window.turnstile?.remove(id)
    }
  }, [tour])

  if (!CLE_SITE) return null
  return <div ref={zone} className="captcha" />
}
