import { useCallback, useEffect, useRef, useState } from 'react'
import { enregistrerPartie, lirePartie } from '../noyau/base-parties.js'
import { enAvance } from './partie.js'

const SUIVI_MS = 5000
const REESSAI_MS = 3000

/**
 * Une partie en direct. Chaque coup s'affiche tout de suite, puis part en base ; sans réseau, on réessaie.
 * Si un autre téléphone a compté entre-temps, sa version gagne et la personne est prévenue.
 */
export function usePartie(id) {
  const [vue, setVue] = useState({ partie: null, statut: null, alerte: null, erreur: null, attente: false })
  const r = useRef({ etat: null, version: 0, sale: false, enVol: false })

  const adopter = useCallback((p, alerte = null) => {
    Object.assign(r.current, { etat: p.etat, version: p.version, sale: false })
    setVue({ partie: p.etat, statut: p.statut, alerte, erreur: null, attente: false })
  }, [])

  const envoyer = useCallback(async () => {
    const l = r.current
    if (l.enVol) return
    l.enVol = true
    while (l.sale) {
      l.sale = false
      const { data, erreur } = await enregistrerPartie(id, l.version, l.etat)
      if (!erreur) { l.version = data; setVue((v) => (v.attente ? { ...v, attente: false } : v)); continue }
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
      if (data && data.version >= l.version && (premier || data.version !== l.version || data.statut !== 'en_cours')) adopter(data)
      if (erreur && premier) setVue((v) => ({ ...v, erreur }))
    }
    lire(true)
    const t = setInterval(() => lire(false), SUIVI_MS)
    return () => { actif = false; clearInterval(t) }
  }, [id, adopter])

  // L'écran reste allumé pendant la partie, quand le téléphone le permet.
  useEffect(() => {
    let verrou = null
    const prendre = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((v) => { verrou = v }).catch(() => {}) }
    prendre()
    document.addEventListener('visibilitychange', prendre)
    return () => { document.removeEventListener('visibilitychange', prendre); verrou?.release() }
  }, [])

  const changer = useCallback((coups) => {
    const l = r.current
    l.etat = { ...l.etat, coups }
    l.sale = true
    setVue((v) => ({ ...v, partie: l.etat, alerte: null }))
    envoyer()
  }, [envoyer])

  return {
    ...vue,
    jouer: useCallback((coup) => changer([...r.current.etat.coups, coup]), [changer]),
    annuler: useCallback(() => changer(r.current.etat.coups.slice(0, -1)), [changer]),
  }
}
