import { useCallback, useEffect, useState } from 'react'
import { chargerClassements, chargerResultats } from '../noyau/base-resultats.js'

/** Résultats récents et classements du groupe ; rechargés à la demande et au retour sur l'app. */
export function useResultats(groupeId) {
  const [etat, setEtat] = useState({ pret: false, resultats: [], variations: [], elo: [], saison: [], erreur: null })
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    let actif = true
    Promise.all([chargerResultats(groupeId), chargerClassements(groupeId)]).then(([r, c]) => {
      if (actif) setEtat({ pret: true, ...r, elo: c.elo, saison: c.saison, erreur: r.erreur ?? c.erreur })
    })
    return () => { actif = false }
  }, [groupeId, tour])

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') recharger() }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [recharger])

  return { ...etat, recharger }
}
