import { useEffect, useState } from 'react'
import { chargerActions } from '../noyau/base.js'
import { pastilles } from './navigation.js'

/** Pastilles de navigation, rechargées à chaque changement de page et au retour sur l'app. Met à jour le badge de l'icône si possible. */
export function useActions(groupeId, page) {
  const [actions, setActions] = useState(null)
  const [tour, setTour] = useState(0)

  useEffect(() => {
    if (!groupeId) return
    let actif = true
    chargerActions(groupeId).then(({ actions: a }) => { if (actif) setActions(a) })
    return () => { actif = false }
  }, [groupeId, page, tour])

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') setTour((t) => t + 1) }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [])

  const p = pastilles(groupeId ? actions : null)
  useEffect(() => {
    if (!('setAppBadge' in navigator)) return
    const appel = p.total ? navigator.setAppBadge(p.total) : navigator.clearAppBadge()
    appel?.catch(() => {})
  }, [p.total])
  return p
}
