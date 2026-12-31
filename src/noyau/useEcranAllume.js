import { useEffect } from 'react'

/** L'écran reste allumé tant que la page est ouverte, quand le téléphone le permet. */
export function useEcranAllume() {
  useEffect(() => {
    let verrou = null
    const prendre = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((v) => { verrou = v }).catch(() => {}) }
    prendre()
    document.addEventListener('visibilitychange', prendre)
    return () => { document.removeEventListener('visibilitychange', prendre); verrou?.release() }
  }, [])
}
