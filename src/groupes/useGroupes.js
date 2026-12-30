import { useCallback, useEffect, useState } from 'react'
import { chargerGroupe, listerMesGroupes } from '../noyau/base-groupes.js'

/**
 * Mes groupes et le détail du groupe courant (membres, joueurs, disciplines).
 * groupes : undefined pendant le chargement. groupe : null sans groupe, undefined pendant le chargement.
 */
export function useGroupes(userId, groupeCourantId) {
  const [groupes, setGroupes] = useState(undefined)
  const [detail, setDetail] = useState({ id: null })
  const [erreur, setErreur] = useState(null)
  const [tour, setTour] = useState(0)
  const recharger = useCallback(() => setTour((t) => t + 1), [])

  useEffect(() => {
    let actif = true
    listerMesGroupes(userId).then(({ groupes: g, erreur: err }) => {
      if (!actif) return
      setErreur(err)
      if (!err) setGroupes(g)
    })
    return () => { actif = false }
  }, [userId, tour])

  const courant = groupes?.find((g) => g.id === groupeCourantId) ?? groupes?.[0] ?? null
  const courantId = courant?.id

  useEffect(() => {
    if (!courantId) return
    let actif = true
    chargerGroupe(courantId).then((d) => {
      if (!actif) return
      if (d.erreur) setErreur(d.erreur)
      else setDetail({ id: courantId, ...d })
    })
    return () => { actif = false }
  }, [courantId, tour])

  let groupe
  if (groupes === undefined) groupe = undefined
  else if (!courant) groupe = null
  else groupe = detail.id === courant.id ? { ...courant, ...detail } : undefined

  return { groupes, groupe, erreur, recharger }
}
