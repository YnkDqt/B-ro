import { useCallback, useEffect, useState } from 'react'
import { chargerAnnuels } from '../noyau/base-annee.js'
import { chargerObjectifs } from '../noyau/base-objectifs.js'
import { chargerParisDefis } from '../noyau/base-paris.js'
import { chargerParties } from '../noyau/base-parties.js'
import { chargerPerformances } from '../noyau/base-records.js'
import { chargerClassements, chargerResultats, chargerSoiree } from '../noyau/base-resultats.js'
import { debutSaison } from '../noyau/temps.js'

const VIDE = {
  groupeId: null, tour: 0, resultats: [], variations: [], elo: [], saison: [], duels: [], performances: [], historique: [], champions: [],
  soiree: null, bilan: [], paris: [], mises: [], defis: [], gages: [], objectifs: [], atteints: [], parties: [], annuels: [], erreur: null,
}

/** Tout ce qui se passe dans le groupe ; rechargé à la demande et au retour sur l'app. pret : données du bon groupe. */
export function useDonnees(groupeId) {
  const [etat, setEtat] = useState(VIDE)
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    if (!groupeId) return
    let actif = true
    Promise.all([
      chargerResultats(groupeId), chargerClassements(groupeId), chargerPerformances(groupeId), chargerSoiree(groupeId),
      chargerParisDefis(groupeId), chargerObjectifs(groupeId, debutSaison()), chargerParties(groupeId), chargerAnnuels(),
    ]).then((parts) => {
      if (actif) setEtat({ ...Object.assign({}, ...parts), erreur: parts.find((p) => p.erreur)?.erreur ?? null, groupeId, tour })
    })
    return () => { actif = false }
  }, [groupeId, tour])

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') recharger() }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [recharger])

  return { donnees: { ...etat, pret: Boolean(groupeId) && etat.groupeId === groupeId }, recharger }
}
