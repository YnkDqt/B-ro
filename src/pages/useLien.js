import { useEffect, useRef, useState } from 'react'
import { lireLien } from './lien.js'

// Lu une seule fois au chargement ; usePage retire ensuite les paramètres de l'adresse.
const DEPART = lireLien(window.location.search)

/** Suit la notification touchée, app fermée (adresse) ou déjà ouverte (message du service worker). Passe d'abord dans le bon groupe ; un groupe quitté est ignoré. */
export function useLien({ groupes, groupe, changerGroupe, allerA }) {
  const [lien, setLien] = useState(DEPART)
  const enCours = useRef(null)
  useEffect(() => {
    const sw = navigator.serviceWorker
    if (!sw) return
    const recevoir = (e) => { if (e.data?.lien) setLien(lireLien(e.data.lien)) }
    sw.addEventListener('message', recevoir)
    return () => sw.removeEventListener('message', recevoir)
  }, [])
  useEffect(() => {
    if (!lien || !groupe || enCours.current === lien) return
    enCours.current = lien
    const suivre = async () => {
      const connu = groupes.some((g) => g.id === lien.groupeId)
      const ici = connu && (groupe.id === lien.groupeId || !(await changerGroupe(lien.groupeId)).erreur)
      setLien(null)
      if (ici) allerA(lien.page, lien.params)
    }
    suivre()
  }, [lien, groupes, groupe, changerGroupe, allerA])
}
