import { useEffect, useState } from 'react'
import { chargerActions } from '../noyau/base.js'
import { totalActions } from './navigation.js'

/** Nombre de choses qui m'attendent, rechargé quand « signal » change. Met à jour le badge de l'icône si possible. */
export function useActions(groupeId, signal) {
  const [actions, setActions] = useState(null)

  useEffect(() => {
    if (!groupeId) return
    let actif = true
    chargerActions(groupeId).then(({ actions: a }) => { if (actif) setActions(a) })
    return () => { actif = false }
  }, [groupeId, signal])

  const total = groupeId ? totalActions(actions) : 0
  useEffect(() => {
    if (!('setAppBadge' in navigator)) return
    const appel = total ? navigator.setAppBadge(total) : navigator.clearAppBadge()
    appel?.catch(() => {})
  }, [total])
  return total
}
