// Point d'entrée des moteurs : une partie est une liste de coups, rejouée depuis le début. Annuler = enlever le dernier. Pur et testé.
import { chrono } from './chrono.js'
import { echanges, tennis } from './echanges.js'
import { cricket, x01 } from './flechettes.js'
import { bowling, molkky, yams } from './lancers.js'
import { manches } from './manches.js'
import { rangsDepuisCles } from './outils.js'

const MOTEURS = { x01, cricket, echanges, tennis, manches, molkky, yams, bowling, chrono }

/** État de la partie après ses coups. partie : { moteur, options, camps, coups } */
export function rejouer({ moteur, options, camps, coups }) {
  const m = MOTEURS[moteur]
  return coups.reduce((e, c) => (e.fini && !m.corrigeable ? e : m.jouer(e, c, options)), m.creer(options, camps.length))
}

/** Chaque coup compté, avec l'état d'avant et d'après : [{ coup, avant, apres }]. */
export function etapes({ moteur, options, camps, coups }) {
  const m = MOTEURS[moteur]
  const suite = []
  let avant = m.creer(options, camps.length)
  for (const coup of coups) {
    if (avant.fini) break
    const apres = m.jouer(avant, coup, options)
    suite.push({ coup, avant, apres })
    avant = apres
  }
  return suite
}

export const scoresDe = (partie, etat = rejouer(partie)) => MOTEURS[partie.moteur].scores(etat, partie.options)

/** Camps à envoyer au résultat : joueurs, rang, score. Pas de score quand il ne dit pas qui a gagné (501 arrêté en route : 0 à 0 en manches) ; une course garde ses temps, même à la même seconde. */
export function campsFinaux(partie, etat = rejouer(partie)) {
  const rangs = rangsDepuisCles(MOTEURS[partie.moteur].cles(etat, partie.options))
  const scores = scoresDe(partie, etat)
  const muet = partie.moteur !== 'chrono' && new Set(scores).size === 1 && new Set(rangs).size > 1
  return partie.camps.map((joueurs, i) => ({ joueurs, rang: rangs[i], score: muet ? null : scores[i] }))
}
