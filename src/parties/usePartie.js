import { useCallback, useEffect, useRef, useState } from 'react'
import { garderPartie, oublierPartie, partieGardee } from '../noyau/brouillon.js'
import { enregistrerPartie, lirePartie } from '../noyau/base-parties.js'
import { useEcranAllume } from '../noyau/useEcranAllume.js'
import { aRenvoyer, enAvance } from './partie.js'

const SUIVI_MS = 2500
const REESSAI_MS = 3000

/**
 * Une partie en direct. Chaque coup s'affiche tout de suite, reste sur ce téléphone, puis part en base ; sans réseau, on réessaie.
 * App fermée avant l'envoi : les coups gardés repartent à la réouverture de la partie.
 * Si un autre téléphone a compté entre-temps, sa version gagne et la personne est prévenue.
 */
export function usePartie(id) {
  const [vue, setVue] = useState({ partie: null, statut: null, alerte: null, erreur: null, attente: false })
  const r = useRef({ etat: null, version: 0, sale: false, enVol: false })

  const adopter = useCallback((p, alerte = null) => {
    Object.assign(r.current, { etat: p.etat, version: p.version, sale: false })
    oublierPartie(id)
    setVue({ partie: p.etat, statut: p.statut, alerte, erreur: null, attente: false })
  }, [id])

  const envoyer = useCallback(async () => {
    const l = r.current
    if (l.enVol) return
    l.enVol = true
    while (l.sale) {
      l.sale = false
      const { data, erreur } = await enregistrerPartie(id, l.version, l.etat)
      if (!erreur) { l.version = data; if (!l.sale) oublierPartie(id); setVue((v) => (v.attente ? { ...v, attente: false } : v)); continue }
      if (erreur.message === 'partie_modifiee') {
        const { data: p } = await lirePartie(id)
        if (p && p.statut === 'en_cours' && enAvance(l.etat.coups, p.etat.coups)) { l.version = p.version; l.sale = true; continue }
        if (p) { adopter(p, 'Quelqu’un compte aussi sur un autre téléphone : voici sa version.'); break }
      }
      l.sale = true
      setVue((v) => ({ ...v, attente: true }))
      await new Promise((ok) => { setTimeout(ok, REESSAI_MS) })
    }
    l.enVol = false
  }, [id, adopter])

  useEffect(() => {
    let actif = true
    const lire = async (premier) => {
      const l = r.current
      if (l.sale || l.enVol || document.visibilityState !== 'visible') return
      const { data, erreur } = await lirePartie(id)
      if (!actif || l.sale || l.enVol) return
      const gardee = premier && data ? partieGardee(id) : null
      if (aRenvoyer(gardee, data)) {
        Object.assign(l, { etat: gardee.etat, version: data.version, sale: true })
        setVue({ partie: gardee.etat, statut: data.statut, alerte: null, erreur: null, attente: false })
        envoyer()
        return
      }
      if (data && data.version >= l.version && (premier || data.version !== l.version || data.statut !== 'en_cours')) adopter(data)
      if (erreur && premier) setVue((v) => ({ ...v, erreur }))
    }
    lire(true)
    const t = setInterval(() => lire(false), SUIVI_MS)
    return () => { actif = false; clearInterval(t) }
  }, [id, adopter, envoyer])

  useEcranAllume()

  const changer = useCallback((coups) => {
    const l = r.current
    l.etat = { ...l.etat, coups }
    l.sale = true
    garderPartie(id, { version: l.version, etat: l.etat })
    setVue((v) => ({ ...v, partie: l.etat, alerte: null }))
    envoyer()
  }, [id, envoyer])

  return {
    ...vue,
    jouer: useCallback((coup) => changer([...r.current.etat.coups, coup]), [changer]),
    annuler: useCallback(() => changer(r.current.etat.coups.slice(0, -1)), [changer]),
  }
}
