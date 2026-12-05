import { useCallback, useEffect, useRef, useState } from 'react'
import { PAGE_DEPART, pageValide, transition } from './navigation.js'

/** Page courante reliée à l'historique du navigateur : le bouton retour du téléphone ramène au Fil, puis quitte. */
export function usePage() {
  const [page, setPage] = useState(PAGE_DEPART)
  const courante = useRef(PAGE_DEPART)

  useEffect(() => {
    window.history.replaceState({ page: PAGE_DEPART }, '')
    const auRetour = (e) => {
      const p = pageValide(e.state?.page)
      courante.current = p
      setPage(p)
    }
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [])

  const allerA = useCallback((cible) => {
    const action = transition(courante.current, cible)
    if (action === 'aucune') return
    if (action === 'revenir') {
      // La page de départ est juste derrière : le retour déclenche popstate, qui met la page à jour.
      if (window.history.state?.page !== PAGE_DEPART) return window.history.back()
    } else if (action === 'empiler') {
      window.history.pushState({ page: cible }, '')
    } else {
      window.history.replaceState({ page: cible }, '')
    }
    courante.current = cible
    setPage(cible)
  }, [])

  return [page, allerA]
}
