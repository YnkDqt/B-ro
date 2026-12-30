// Fléchettes : x01 (301, 501…) et cricket. Purs et testés. Un coup = une volée.
import { copie, suivant } from './outils.js'

const TRIPLES = Array.from({ length: 20 }, (_, i) => 20 - i)
const DOUBLES = [20, 16, 18, 12, 8, 10, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1]
const COUPS = [
  ...TRIPLES.map((n) => ({ v: n, nom: String(n) })), ...TRIPLES.map((n) => ({ v: n * 3, nom: `T${n}` })),
  { v: 25, nom: '25' }, { v: 50, nom: 'Bull' }, ...TRIPLES.map((n) => ({ v: n * 2, nom: `D${n}` })),
]
const FINS_DOUBLE = [...DOUBLES.map((n) => ({ v: n * 2, nom: `D${n}` })), { v: 50, nom: 'Bull' }]
const DEPARTS = [...COUPS.filter((c) => c.nom.startsWith('T')), { v: 50, nom: 'Bull' }, ...COUPS.filter((c) => c.v < 21)]
const IMPOSSIBLES = [163, 166, 169, 172, 173, 175, 176, 178, 179]

/** Une façon de finir en 3 fléchettes au plus (« T20 T20 Bull »), ou null. */
export function finirAvec(reste, double = true) {
  const fins = double ? FINS_DOUBLE : COUPS
  const en = (n, r) => {
    if (n === 1) { const f = fins.find((c) => c.v === r); return f && [f.nom] }
    if (n === 2) {
      for (const f of fins) { const a = COUPS.find((c) => c.v === r - f.v); if (a) return [a.nom, f.nom] }
      return null
    }
    for (const d of DEPARTS) { const suite = r > d.v && en(2, r - d.v); if (suite) return [d.nom, ...suite] }
    return null
  }
  if (reste < 1 || reste > 180) return null
  return en(1, reste) ?? en(2, reste) ?? en(3, reste) ?? null
}

export const voleePossible = (p) => Number.isInteger(p) && p >= 0 && p <= 180 && !IMPOSSIBLES.includes(p)

/** Options : depart, sortie ('double' ou 'simple'), manches gagnantes. Coup : { p } points de la volée. */
export const x01 = {
  creer: ({ depart = 501 }, nb) => ({
    camps: Array.from({ length: nb }, () => ({ reste: depart, manches: 0, total: 0, volees: 0, haute: 0 })),
    ouvreur: 0, tour: 0, fini: false, note: null,
  }),
  jouer(etat, { p }, { depart = 501, sortie = 'double', manches = 1 }) {
    const e = copie(etat)
    const c = e.camps[e.tour]
    const reste = c.reste - p
    c.volees += 1
    e.note = null
    if (reste < 0 || (sortie === 'double' && (reste === 1 || (reste === 0 && !finirAvec(p))))) {
      e.note = 'Trop : la volée ne compte pas.'
      e.tour = suivant(e.tour, e.camps.length)
      return e
    }
    c.total += p
    c.haute = Math.max(c.haute, p)
    c.reste = reste
    if (reste > 0) { e.tour = suivant(e.tour, e.camps.length); return e }
    c.manches += 1
    e.fini = c.manches >= manches
    if (e.fini) return e
    e.note = 'Manche gagnée ! On repart.'
    e.camps.forEach((x) => { x.reste = depart })
    e.ouvreur = suivant(e.ouvreur, e.camps.length)
    e.tour = e.ouvreur
    return e
  },
  cles: (e) => e.camps.map((c) => [c.manches, -c.reste]),
  scores: (e) => e.camps.map((c) => c.manches),
}

export const CIBLES = [20, 19, 18, 17, 16, 15, 25]
const ferme = (camp) => CIBLES.every((v) => camp.marques[v] >= 3)

/** Coup : { f: [[valeur, multiplicateur], …] } de 0 à 3 fléchettes. */
export const cricket = {
  creer: (_, nb) => ({
    camps: Array.from({ length: nb }, () => ({ points: 0, marques: Object.fromEntries(CIBLES.map((v) => [v, 0])) })),
    tour: 0, fini: false,
  }),
  jouer(etat, { f }) {
    const e = copie(etat)
    const moi = e.camps[e.tour]
    for (const [v, m] of f) {
      if (!CIBLES.includes(v) || e.fini) continue
      const avant = moi.marques[v]
      moi.marques[v] = Math.min(3, avant + m)
      const surplus = avant + m - 3
      if (surplus > 0 && e.camps.some((c) => c !== moi && c.marques[v] < 3)) moi.points += surplus * v
      e.fini = ferme(moi) && e.camps.every((c) => c.points <= moi.points)
    }
    if (!e.fini) e.tour = suivant(e.tour, e.camps.length)
    return e
  },
  cles: (e) => e.camps.map((c, i) => [e.fini && i === e.tour ? 1 : 0, c.points, Object.values(c.marques).reduce((a, b) => a + b, 0)]),
  scores: (e) => e.camps.map((c) => c.points),
}
