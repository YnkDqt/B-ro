import { useCallback, useEffect, useRef, useState } from 'react'
import { PAGE_DEPART, pageValide, transition } from './navigation.js'

const DEPART = { page: PAGE_DEPART, params: {}, n: 0 }

/** Page courante et ses paramètres, reliés à l'historique : le bouton retour du téléphone remonte d'une page. */
export function usePage() {
  const [etat, setEtat] = useState(DEPART)
  const n = useRef(0)
  const suite = useRef(null) // page à empiler une fois revenu à l'accueil

  const poser = useCallback((e) => {
    n.current = e.n
    setEtat(e)
    window.scrollTo(0, 0)
  }, [])
  const empiler = useCallback((page, params) => {
    const e = { page, params, n: n.current + 1 }
    window.history.pushState(e, '')
    poser(e)
  }, [poser])

  useEffect(() => {
    window.history.replaceState(DEPART, '')
    const auRetour = (ev) => {
      const s = ev.state ?? DEPART
      n.current = s.n ?? 0
      if (suite.current) {
        const [page, params] = suite.current
        suite.current = null
        return empiler(page, params)
      }
      poser({ page: pageValide(s.page), params: s.params ?? {}, n: n.current })
    }
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [empiler, poser])

  const allerA = useCallback((page, params = {}) => {
    const t = transition(n.current, page)
    if (t.reculer) {
      suite.current = t.empiler ? [page, params] : null
      return window.history.go(-t.reculer)
    }
    if (t.empiler) empiler(page, params)
    else window.scrollTo(0, 0)
  }, [empiler])

  return { ...etat, allerA, retour: useCallback(() => window.history.back(), []) }
}
