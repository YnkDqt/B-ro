// Mölkky, yams et bowling. Purs et testés.
import { copie, suivant } from './outils.js'

/** Mölkky. Coup : { q } points du lancer (0 = raté). 50 pile gagne, au-dessus on retombe à 25, trois ratés de suite éliminent. Seul, on joue jusqu'à 50 ou l'élimination. */
export const molkky = {
  creer: (_, nb) => ({ camps: Array.from({ length: nb }, () => ({ points: 0, rates: 0, dehors: false })), tour: 0, fini: false, note: null }),
  jouer(etat, { q }) {
    const e = copie(etat)
    const c = e.camps[e.tour]
    e.note = null
    if (q === 0) {
      c.rates += 1
      if (c.rates === 3) { c.dehors = true; e.note = 'Trois ratés de suite : éliminé.' }
    } else {
      c.rates = 0
      c.points += q
      if (c.points > 50) { c.points = 25; e.note = 'Plus de 50 : retour à 25.' }
    }
    e.fini = c.points === 50 || e.camps.filter((x) => !x.dehors).length <= (e.camps.length > 1 ? 1 : 0)
    if (e.fini) return e
    do { e.tour = suivant(e.tour, e.camps.length) } while (e.camps[e.tour].dehors)
    return e
  },
  cles: (e) => e.camps.map((c) => [c.dehors ? 0 : 1, c.points]),
  scores: (e) => e.camps.map((c) => c.points),
}

const multiples = (n) => Array.from({ length: 6 }, (_, i) => i * n)
const libre = Array.from({ length: 31 }, (_, i) => i).filter((v) => v === 0 || v >= 5)
export const CASES_YAMS = [
  ...['Les 1', 'Les 2', 'Les 3', 'Les 4', 'Les 5', 'Les 6'].map((nom, i) => ({ id: `n${i + 1}`, nom, haut: true, valeurs: multiples(i + 1) })),
  { id: 'brelan', nom: 'Brelan', aide: 'somme des 3 dés', valeurs: multiples(3).concat(18), somme: 3 },
  { id: 'carre', nom: 'Carré', aide: 'somme des 4 dés', valeurs: multiples(4).concat(24), somme: 4 },
  { id: 'full', nom: 'Full', valeurs: [0, 25] },
  { id: 'petite', nom: 'Petite suite', valeurs: [0, 30] },
  { id: 'grande', nom: 'Grande suite', valeurs: [0, 40] },
  { id: 'yams', nom: 'Yams', valeurs: [0, 50] },
  { id: 'chance', nom: 'Chance', aide: 'somme des 5 dés', valeurs: libre },
]

/** Total d'une feuille de yams : cases, 35 points à partir de 63 en haut, 100 par yams supplémentaire. */
export function totalYams({ cases, primes }) {
  const haut = CASES_YAMS.filter((c) => c.haut).reduce((s, c) => s + (cases[c.id] ?? 0), 0)
  const bonus = haut >= 63 ? 35 : 0
  return { haut, bonus, total: Object.values(cases).reduce((s, v) => s + v, 0) + bonus + primes * 100 }
}

/** Coup : { k: case, v: valeur, prime: yams supplémentaire }. */
export const yams = {
  creer: (_, nb) => ({ camps: Array.from({ length: nb }, () => ({ cases: {}, primes: 0 })), tour: 0, fini: false }),
  jouer(etat, { k, v, prime = false }) {
    const e = copie(etat)
    const c = e.camps[e.tour]
    c.cases[k] = v
    if (prime && c.cases.yams === 50) c.primes += 1
    e.fini = e.camps.every((x) => Object.keys(x.cases).length === CASES_YAMS.length)
    if (!e.fini) e.tour = suivant(e.tour, e.camps.length)
    return e
  },
  cles: (e) => e.camps.map((c) => [totalYams(c).total]),
  scores: (e) => e.camps.map((c) => totalYams(c).total),
}

/** Boules d'un joueur → carreaux [{ boules, cumul }] ; cumul null tant que le bonus n'est pas connu. */
export function carreaux(boules) {
  const res = []
  let i = 0
  let cumul = 0
  for (let n = 1; n <= 10 && i < boules.length; n++) {
    const [a, b, c] = [boules[i], boules[i + 1], boules[i + 2]]
    const strike = a === 10
    const spare = !strike && b !== undefined && a + b === 10
    const taille = n === 10 ? (strike || spare ? 3 : 2) : strike ? 1 : 2
    const utiles = strike || spare ? [a, b, c] : [a, b]
    const connu = utiles.every((x) => x !== undefined) && cumul !== null
    cumul = connu ? cumul + utiles.reduce((s, x) => s + x, 0) : null
    res.push({ boules: boules.slice(i, i + taille), cumul, plein: boules.length >= i + taille })
    i += taille
  }
  return res
}

/** Boules d'un carreau comme sur l'écran du bowling : X, /, –. */
export function signes({ boules }) {
  return boules.map((q, i) => (q === 10 && (i !== 1 || boules[0] === 10) ? 'X' : i > 0 && boules[i - 1] !== 10 && boules[i - 1] + q === 10 && !(i === 2 && boules[0] + boules[1] === 10) ? '/' : q || '–')).join(' ')
}

/** Quilles encore debout avant la prochaine boule d'un joueur. */
export function debout(boules) {
  const d = carreaux(boules).at(-1)
  if (!d || d.plein) return 10
  const [a, b] = d.boules
  if (b === undefined) return a === 10 ? 10 : 10 - a
  return a === 10 && b !== 10 ? 10 - b : 10
}

/** Coup : { q } quilles tombées. */
export const bowling = {
  creer: (_, nb) => ({ camps: Array.from({ length: nb }, () => ({ boules: [] })), tour: 0, fini: false }),
  jouer(etat, { q }) {
    const e = copie(etat)
    e.camps[e.tour].boules.push(q)
    if (!carreaux(e.camps[e.tour].boules).at(-1).plein) return e
    e.fini = e.camps.every((c) => { const t = carreaux(c.boules); return t.length === 10 && t[9].plein })
    if (!e.fini) e.tour = suivant(e.tour, e.camps.length)
    return e
  },
  cles: (e) => bowling.scores(e).map((s) => [s]),
  scores: (e) => e.camps.map((c) => carreaux(c.boules).findLast((x) => x.cumul !== null)?.cumul ?? 0),
}
