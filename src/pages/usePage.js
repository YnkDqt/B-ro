import { useCallback, useEffect, useRef, useState } from 'react'
import { saisieOuverte } from '../noyau/brouillon.js'
import { lirePage, retenirPage, seRetient } from './memoire.js'
import { PAGE_DEPART, pageValide, transition } from './navigation.js'

const DEPART = { page: PAGE_DEPART, params: {}, n: 0 }

/** Où ouvrir l'app : sur la saisie laissée en plan, sinon là où on était il y a moins d'une heure, sinon l'accueil. Une notification (adresse avec « ? ») mène à l'accueil. */
function depart(userId) {
  if (window.location.search) return DEPART
  const retenue = saisieOuverte(userId) ?? lirePage(userId)
  return retenue ? { page: pageValide(retenue.page), params: retenue.params, n: 1 } : DEPART
}

/** Page courante et ses paramètres, reliés à l'historique : le bouton retour du téléphone remonte d'une page. */
export function usePage(userId) {
  const [etat, setEtat] = useState(() => depart(userId))
  const n = useRef(etat.n)
  const ouverture = useRef(etat) // la page d'arrivée, à poser une seule fois dans l'historique
  const retenue = useRef(etat)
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
    if (ouverture.current) {
      window.history.replaceState(DEPART, '', window.location.pathname)
      if (ouverture.current.n) window.history.pushState(ouverture.current, '')
      ouverture.current = null
    }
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

  // Retenue à chaque changement, et à l'heure où on quitte l'app. Depuis un formulaire, on retient la page d'avant.
  useEffect(() => {
    if (seRetient(etat.page, etat.params)) retenue.current = etat
    const noter = () => retenirPage(userId, retenue.current)
    noter()
    document.addEventListener('visibilitychange', noter)
    return () => document.removeEventListener('visibilitychange', noter)
  }, [etat, userId])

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
