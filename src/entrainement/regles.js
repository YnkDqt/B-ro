// S'entraîner en solo : déroulé et statistiques. Pur et testé. Le 501, le bowling, le yams et le mölkky utilisent les moteurs des parties.
import { etapes, rejouer, scoresDe } from '../parties/moteurs/index.js'
import { EXERCICES } from './exercices.js'

const virgule = (n) => n.toFixed(1).replace('.', ',')
const BULL = 21

/** Cible numéro n du cadran, de 1 à 21 : « 7 », « Bull ». */
export const nomCible = (n) => (n === BULL ? 'Bull' : String(n))

/** Meilleure volée d'un 501 ou d'un 301, lue coup après coup. */
function meilleureVolee(partie) {
  return etapes(partie).reduce((m, { avant, apres }) => {
    const [a, b] = [avant.camps[0], apres.camps[0]]
    return b.volees > a.volees ? Math.max(m, Number(b.derniere.split(' : ')[1] ?? 0)) : m
  }, 0)
}

const DEROULES = {
  x01({ depart }, coups) {
    const partie = { moteur: 'x01', options: { depart, sortie: 'double', manches: 1 }, camps: [[]], coups }
    const etat = rejouer(partie)
    return { partie, etat, fleches: etat.camps[0].fleches, volee: meilleureVolee(partie), fini: etat.fini }
  },
  partie({ moteur }, coups) {
    const partie = { moteur, options: {}, camps: [[]], coups }
    const etat = rejouer(partie)
    return { partie, etat, fleches: coups.length, score: scoresDe(partie, etat)[0], fini: etat.fini, perdu: Boolean(etat.camps[0].dehors) }
  },
  cadran(_, coups) {
    const touches = coups.reduce((s, c) => s + c.n, 0)
    return { fleches: coups.length, touches, cible: Math.min(BULL, touches + 1), fini: touches === BULL }
  },
  doubles: ({ n }, coups) => ({ fleches: coups.length * n, touches: coups.reduce((s, c) => s + c.n, 0), cible: Math.min(BULL, coups.length + 1), fini: coups.length === BULL }),
  essais: ({ n }, coups) => ({ fleches: coups.length, touches: coups.reduce((s, c) => s + c.n, 0), fini: coups.length === n }),
  pistes: ({ n }, coups) => ({ fleches: coups.length, score: coups.reduce((s, c) => s + c.n, 0), fini: coups.length === n }),
  score: (_, coups) => ({ fleches: 1, score: coups[0]?.n ?? 0, fini: coups.length > 0 }),
}

/**
 * Rejoue une séance : { fleches (coups joués), touches, volee, score, fini, perdu }, et selon l'exercice
 * cible (cadran, doubles) ou partie et etat (ceux du moteur).
 */
export function derouler(genre, coups) {
  const exercice = EXERCICES[genre]
  return { touches: 0, volee: null, score: null, perdu: false, ...DEROULES[exercice.type](exercice, coups) }
}

/** Mes chiffres sur un genre, ou null : { nb, record, moyenne, volee, points } ; points : pour la courbe. */
export function statistiques(entrainements, genre) {
  const { mesure, sens, afficher, depart } = EXERCICES[genre]
  const liste = entrainements.filter((e) => e.genre === genre)
  if (liste.length === 0) return null
  const valeurs = liste.map(mesure)
  const moyenne = depart ? (3 * depart * liste.length) / liste.reduce((s, e) => s + e.fleches, 0) : valeurs.reduce((s, v) => s + v, 0) / valeurs.length
  return {
    nb: liste.length, record: afficher(sens === 'min' ? Math.min(...valeurs) : Math.max(...valeurs)),
    moyenne: depart ? `${virgule(moyenne)} par volée` : afficher(moyenne),
    volee: depart ? Math.max(...liste.map((e) => e.volee ?? 0)) : null,
    points: liste.map((e, i) => ({ x: new Date(e.fini_le).getTime(), y: valeurs[i] })),
  }
}

/** Vrai si cette séance fait mieux que toutes les précédentes (il en faut au moins une). */
export function recordBattu(entrainements, seance) {
  const { mesure, sens } = EXERCICES[seance.genre]
  const avant = entrainements.filter((e) => e.genre === seance.genre).map(mesure)
  return avant.length > 0 && avant.every((v) => (sens === 'min' ? mesure(seance) < v : mesure(seance) > v))
}
