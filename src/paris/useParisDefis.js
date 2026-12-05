import { useCallback, useEffect, useState } from 'react'
import { chargerParisDefis } from '../noyau/base-paris.js'

/** Paris, mises, défis et gages du groupe ; rechargés à la demande et au retour sur l'app. */
export function useParisDefis(groupeId) {
  const [etat, setEtat] = useState({ pret: false, paris: [], mises: [], defis: [], gages: [], erreur: null })
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    let actif = true
    chargerParisDefis(groupeId).then((d) => { if (actif) setEtat({ pret: true, ...d }) })
    return () => { actif = false }
  }, [groupeId, tour])

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') recharger() }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [recharger])

  return { ...etat, recharger }
}
