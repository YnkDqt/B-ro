import { useEffect, useMemo, useState } from 'react'
import { chargerMoi } from '../noyau/base-moi.js'
import { chiffres, recordsPerso } from './bilan.js'
import { historiqueFlechettes } from './flechettes.js'

/** Mes records perso et mes chiffres ; relus quand les données du groupe changent. { pret, source, persos, bilan, histo, erreur } ; source : de quoi calculer autre chose (badges). */
export function useMoi({ userId, donnees }) {
  const [lu, setLu] = useState(null)
  useEffect(() => {
    let actif = true
    chargerMoi(userId).then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [userId, donnees.tour])
  return useMemo(() => {
    if (!lu || lu.erreur) return { pret: false, persos: [], bilan: null, histo: null, erreur: lu?.erreur ?? null }
    const source = { ...lu, estSoi: (j) => j.user_id === userId }
    return { pret: true, source, persos: recordsPerso({ ...lu, userId }), bilan: chiffres(source), histo: historiqueFlechettes({ ...lu, ids: new Set(lu.joueurs.filter((j) => j.user_id === userId).map((j) => j.id)) }), erreur: null }
  }, [lu, userId])
}
