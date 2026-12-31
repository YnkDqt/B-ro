// S'entraîner seul aux fléchettes : déroulé et statistiques. Pur et testé. Le 501 et le 301 utilisent le moteur des parties.
import { x01 } from '../parties/moteurs/flechettes.js'

const virgule = (n) => n.toFixed(1).replace('.', ',')
const BULL = 21
const parDouble = 3

/** Cible numéro n du cadran, de 1 à 21 : « 7 », « Bull ». */
export const nomCible = (n) => (n === BULL ? 'Bull' : String(n))

/** mesure : ce qu'on cherche à améliorer, sens et affichage compris. */
export const GENRES = {
  501: { nom: '501', aide: 'Finis sur un double, en le moins de fléchettes possible.', depart: 501, sens: 'min', mesure: (e) => e.fleches, afficher: (v) => `${Math.round(v)} fléchettes` },
  301: { nom: '301', aide: 'Pareil, en plus court.', depart: 301, sens: 'min', mesure: (e) => e.fleches, afficher: (v) => `${Math.round(v)} fléchettes` },
  horloge: { nom: 'Le tour du cadran', aide: 'De 1 à 20 dans l’ordre, puis le bull. Compte tes fléchettes.', sens: 'min', mesure: (e) => e.fleches, afficher: (v) => `${Math.round(v)} fléchettes` },
  doubles: { nom: 'Les doubles', aide: `${parDouble} fléchettes sur chaque double, bull compris.`, sens: 'max', mesure: (e) => (e.touches / e.fleches) * 100, afficher: (v) => `${Math.round(v)}\u00a0%` },
}

/** Rejoue une séance : { fleches, touches, volee, fini, cible } et, au 501 ou au 301, etat (celui du moteur). */
export function derouler(genre, coups) {
  const { depart } = GENRES[genre]
  if (depart) {
    const options = { depart, sortie: 'double', manches: 1 }
    let [etat, volee] = [x01.creer(options, 1), 0]
    for (const coup of coups) {
      const avant = etat.camps[0]
      etat = x01.jouer(etat, coup, options)
      if (etat.camps[0].volees > avant.volees) volee = Math.max(volee, Number(etat.camps[0].derniere.split(' : ')[1] ?? 0))
    }
    return { etat, options, fleches: etat.camps[0].fleches, touches: 0, volee, fini: etat.fini }
  }
  const touches = coups.reduce((s, c) => s + c.n, 0)
  if (genre === 'doubles') return { fleches: coups.length * parDouble, touches, volee: null, cible: Math.min(BULL, coups.length + 1), fini: coups.length === BULL }
  return { fleches: coups.length, touches, volee: null, cible: Math.min(BULL, touches + 1), fini: touches === BULL }
}

/** Mes chiffres sur un genre, ou null : { nb, record, moyenne, volee, points } ; points : pour la courbe. */
export function statistiques(entrainements, genre) {
  const { mesure, sens, afficher, depart } = GENRES[genre]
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
  const { mesure, sens } = GENRES[seance.genre]
  const avant = entrainements.filter((e) => e.genre === seance.genre).map(mesure)
  return avant.length > 0 && avant.every((v) => (sens === 'min' ? mesure(seance) < v : mesure(seance) > v))
}
