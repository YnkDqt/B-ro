import { useEffect, useState } from 'react'
import { joueurDuCompte } from '../groupes/joueurs.js'
import { chargerGroupe } from '../noyau/base-groupes.js'
import { chargerDonnees } from '../pages/useDonnees.js'

/** Mes autres groupes actifs et leurs données, lus seulement quand on les demande : { pret, apps: [{ groupe, moi, donnees }], erreur }. */
export function useAutresGroupes({ groupe, groupes, userId, donnees }, voulu) {
  const [lu, setLu] = useState({ pret: false, apps: [], erreur: null })
  useEffect(() => {
    if (!voulu) return
    let actif = true
    const autres = groupes.filter((g) => g.id !== groupe.id && !g.archive_le)
    Promise.all(autres.map(async (g) => {
      const [details, siennes] = await Promise.all([chargerGroupe(g.id), chargerDonnees(g.id, g.saison)])
      const complet = { ...g, ...details }
      return { groupe: complet, moi: details.erreur ? null : joueurDuCompte(complet, userId), donnees: siennes, erreur: details.erreur ?? siennes.erreur }
    })).then((apps) => {
      if (actif) setLu({ pret: true, apps: apps.filter((a) => a.moi && !a.erreur), erreur: apps.find((a) => a.erreur)?.erreur ?? null })
    })
    return () => { actif = false }
  }, [voulu, groupe.id, groupes, userId, donnees.tour])
  return lu
}
