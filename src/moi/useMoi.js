import { useEffect, useMemo, useState } from 'react'
import { chargerMoi } from '../noyau/base-moi.js'
import { chiffres, recordsPerso } from './bilan.js'
import { historiqueFlechettes } from './flechettes.js'

/** Mes records perso et mes chiffres ; relus quand les données du groupe changent. { pret, persos, bilan, histo, erreur } */
export function useMoi({ userId, donnees }) {
  const [lu, setLu] = useState(null)
  useEffect(() => {
    let actif = true
    chargerMoi(userId).then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [userId, donnees.tour])
  return useMemo(() => (!lu || lu.erreur
    ? { pret: false, persos: [], bilan: null, histo: null, erreur: lu?.erreur ?? null }
    : { pret: true, persos: recordsPerso({ ...lu, userId }), bilan: chiffres({ ...lu, estSoi: (j) => j.user_id === userId }), histo: historiqueFlechettes({ ...lu, ids: new Set(lu.joueurs.filter((j) => j.user_id === userId).map((j) => j.id)) }), erreur: null }), [lu, userId])
}
