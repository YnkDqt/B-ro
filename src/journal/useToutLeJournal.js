import { useEffect, useMemo, useState } from 'react'
import { chargerPerformances } from '../noyau/base-records.js'
import { chargerResultats, RECENTS } from '../noyau/base-resultats.js'

/** Les données du groupe, avec tous ses matchs et toutes ses marques dès que voulu est vrai (sinon les derniers). coupe : il en reste peut-être de plus anciens. */
export function useToutLeJournal({ groupe, donnees }, voulu) {
  const [lu, setLu] = useState(null)
  useEffect(() => {
    if (!voulu) return
    let actif = true
    Promise.all([chargerResultats(groupe.id, true), chargerPerformances(groupe.id, true)]).then(([matchs, marques]) => {
      if (actif) setLu({ resultats: matchs.resultats, variations: matchs.variations, performances: marques.performances, erreur: matchs.erreur ?? marques.erreur })
    })
    return () => { actif = false }
  }, [voulu, groupe.id, donnees.tour])
  const pret = voulu && lu && !lu.erreur
  return {
    donnees: useMemo(() => (pret ? { ...donnees, ...lu } : donnees), [pret, donnees, lu]),
    lecture: voulu && !lu, erreur: voulu ? lu?.erreur ?? null : null,
    coupe: !pret && Math.max(donnees.resultats.length, donnees.performances.length) >= RECENTS,
  }
}
