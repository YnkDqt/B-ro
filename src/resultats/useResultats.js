import { useCallback, useEffect, useState } from 'react'
import { chargerPerformances } from '../noyau/base-records.js'
import { chargerClassements, chargerResultats, chargerSoiree } from '../noyau/base-resultats.js'

/** Résultats, performances, records et classements du groupe ; rechargés à la demande et au retour sur l'app. */
export function useResultats(groupeId) {
  const [etat, setEtat] = useState({ pret: false, resultats: [], variations: [], elo: [], saison: [], performances: [], historique: [], champions: [], soiree: null, bilan: [], erreur: null })
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    let actif = true
    Promise.all([chargerResultats(groupeId), chargerClassements(groupeId), chargerPerformances(groupeId), chargerSoiree(groupeId)])
      .then(([r, c, p, s]) => {
        if (actif) setEtat({ pret: true, ...r, elo: c.elo, saison: c.saison, ...p, soiree: s.soiree, bilan: s.bilan, erreur: r.erreur ?? c.erreur ?? p.erreur ?? s.erreur })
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
