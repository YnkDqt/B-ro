import { useCallback, useEffect, useState } from 'react'
import { finDeTour, PIQUES, PIRES, tirage } from './annonces.js'

const synthese = typeof window === 'undefined' ? null : window.speechSynthesis ?? null
const pique = tirage(PIQUES)
const pire = tirage(PIRES)
let choix = true // retenu d'une partie à l'autre, tant que l'app reste ouverte
let phrase = null // gardée ici : certains navigateurs coupent une phrase que plus rien ne retient

function parler(texte) {
  if (synthese.speaking || synthese.pending) synthese.cancel()
  phrase = new SpeechSynthesisUtterance(texte)
  const voix = synthese.getVoices().filter((v) => v.lang.startsWith('en'))
  phrase.voice = voix.find((v) => /^en[-_]GB/.test(v.lang)) ?? voix[0] ?? null
  phrase.lang = phrase.voice?.lang ?? 'en-GB'
  synthese.speak(phrase)
}

/** La voix de l'arbitre, celle du téléphone. possible : faux si l'appareil ne sait pas parler. À appeler dans le geste qui joue la fléchette : les navigateurs refusent de parler sinon. */
export function useVoix() {
  const [active, setActive] = useState(choix)
  useEffect(() => {
    synthese?.getVoices() // la liste arrive en différé : on la demande d'avance
    return () => synthese?.cancel()
  }, [])
  const basculer = () => {
    choix = !active
    setActive(choix)
    if (choix) parler('Game on!')
    else synthese.cancel()
  }
  const annoncer = useCallback((tour) => {
    const fin = synthese && choix && finDeTour(tour)
    if (fin) parler([fin.score, fin.rates === 3 ? pire() : fin.rates > 0 && pique()].filter(Boolean).join(' '))
  }, [])
  return { possible: Boolean(synthese), active, basculer, annoncer }
}
