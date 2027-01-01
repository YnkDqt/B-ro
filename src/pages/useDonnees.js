import { useCallback, useEffect, useState } from 'react'
import { debutSaison } from '../classements/saison.js'
import { chargerAmbiance } from '../noyau/base-ambiance.js'
import { chargerAnnuels } from '../noyau/base-annee.js'
import { chargerConcours } from '../noyau/base-concours.js'
import { chargerObjectifs } from '../noyau/base-objectifs.js'
import { chargerOlympiades } from '../noyau/base-olympiades.js'
import { chargerAnnees } from '../noyau/base-palmares.js'
import { chargerParisDefis } from '../noyau/base-paris.js'
import { chargerParties } from '../noyau/base-parties.js'
import { chargerPronos } from '../noyau/base-pronos.js'
import { chargerPerformances } from '../noyau/base-records.js'
import { chargerClassements, chargerResultats, chargerSoiree } from '../noyau/base-resultats.js'
import { chargerSaisons } from '../noyau/base-saisons.js'
import { chargerTournois } from '../noyau/base-tournois.js'

const VIDE = {
  groupeId: null, tour: 0, resultats: [], variations: [], elo: [], saison: [], duels: [], deltas: [], performances: [], historique: [], champions: [],
  soiree: null, bilan: [], paris: [], mises: [], defis: [], gages: [], objectifs: [], atteints: [], marques: [], parties: [], annuels: [], avancees: [], mots: [],
  tournois: [], olympiades: [], concours: [], pronos: [], annees: [], saisons: [], annonces: [], ideesGages: [], titres: [], anniversaire: { matchs: [], marques: [] }, erreur: null,
}

/** Tout ce qui se passe dans un groupe, en une fois. */
export async function chargerDonnees(groupeId, saison) {
  const debut = debutSaison(saison)
  const parts = await Promise.all([
    chargerResultats(groupeId), chargerClassements(groupeId, debut), chargerPerformances(groupeId), chargerSoiree(groupeId),
    chargerParisDefis(groupeId), chargerObjectifs(groupeId, debut), chargerParties(groupeId), chargerAnnuels(groupeId), chargerAmbiance(groupeId), chargerTournois(groupeId), chargerOlympiades(groupeId), chargerConcours(groupeId), chargerPronos(groupeId), chargerAnnees(groupeId), chargerSaisons(groupeId),
  ])
  return { ...Object.assign({}, ...parts), erreur: parts.find((p) => p.erreur)?.erreur ?? null }
}

/** Les données du groupe courant ; rechargé à la demande et au retour sur l'app. pret : données du bon groupe. */
export function useDonnees(groupeId, saison) {
  const [etat, setEtat] = useState(VIDE)
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    if (!groupeId) return
    let actif = true
    chargerDonnees(groupeId, saison).then((lu) => { if (actif) setEtat({ ...lu, groupeId, tour }) })
    return () => { actif = false }
  }, [groupeId, saison, tour])

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') recharger() }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [recharger])

  return { donnees: { ...etat, pret: Boolean(groupeId) && etat.groupeId === groupeId }, recharger }
}
