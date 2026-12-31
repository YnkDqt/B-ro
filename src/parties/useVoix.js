import { useCallback, useEffect, useRef, useState } from 'react'
import { enregistrerPreferences, lirePreferences } from '../noyau/auth.js'
import { finDeTour, tirage } from './annonces.js'
import { jouer, preparer, taire } from './lecteurVoix.js'
import { BRAVOS, PIQUES, PIRES, texteDe } from './phrases.js'

export const VOIX = [{ id: 'homme', nom: 'Homme' }, { id: 'femme', nom: 'Femme' }, { id: 'non', nom: 'Coupée' }]
const DEFAUT = { voix: 'homme', public: true }
const SOUVENT = ['rien', 'trop', 'manche', 'match', 's-26', 's-41', 's-45', 's-60', 's-81', 's-85', 's-100']
const TIRAGES = { pique: tirage(PIQUES.length), pire: tirage(PIRES.length), bravo: tirage(BRAVOS.length) }
const synthese = typeof window === 'undefined' ? null : window.speechSynthesis ?? null
let phrase = null // gardée ici : certains navigateurs coupent une phrase que plus rien ne retient

/** Secours, si un son ne se charge pas (réseau) : la voix du téléphone. */
function parler(ids) {
  if (!synthese) return
  synthese.cancel()
  phrase = new SpeechSynthesisUtterance(ids.map(texteDe).join(' '))
  phrase.lang = 'en-GB'
  synthese.speak(phrase)
}

function dire(reglage, ids, foule = null) {
  if (reglage.voix === 'non') return
  synthese?.cancel()
  jouer(ids.map((id) => `${reglage.voix}/${id}`), reglage.public && foule ? `foule/${foule}` : null).catch(() => parler(ids))
}

const couper = () => { taire(); synthese?.cancel() }

/**
 * L'arbitre des fléchettes. reglage : { voix, public } du compte, null le temps de le lire ; regler(changement) l'enregistre et fait entendre un extrait.
 * vierge : vrai quand une partie est prête et que rien n'est joué, l'arbitre lance alors « Game on! ».
 * annoncer(tour) : à appeler dans le geste, les navigateurs refusent le son sinon.
 */
export function useVoix(vierge = false) {
  const ouverte = useRef(false)
  const [reglage, setReglage] = useState(null)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    let actif = true
    lirePreferences().then((p) => {
      if (!actif) return
      const lu = { ...DEFAUT, ...p.flechettes }
      setReglage(lu)
      if (lu.voix !== 'non') preparer([...SOUVENT.map((id) => `${lu.voix}/${id}`), ...(lu.public ? ['foule/ouais', 'foule/folie', 'foule/oh'] : [])])
    })
    return () => { actif = false; couper() }
  }, [])
  useEffect(() => {
    if (!reglage || !vierge || ouverte.current) return
    ouverte.current = true
    dire(reglage, ['debut'])
  }, [reglage, vierge])
  const regler = async (changement) => {
    const nouveau = { ...reglage, ...changement }
    setReglage(nouveau)
    if (nouveau.voix === 'non') couper()
    else dire(nouveau, ['s-180'], 'folie')
    setErreur(await enregistrerPreferences({ flechettes: nouveau }))
  }
  const annoncer = useCallback((tour) => {
    const fin = reglage && finDeTour(tour)
    if (fin) dire(reglage, [...fin.score, ...(fin.mot ? [`${fin.mot}-${TIRAGES[fin.mot]()}`] : []), ...fin.suite], fin.public)
  }, [reglage])
  return { reglage, regler, erreur, annoncer }
}
