// Fléchettes : x01 (301, 501…) et cricket. Purs et testés. Un coup = une fléchette { d: [valeur, multiplicateur] }.
// Les parties commencées avant le 30/12/2026 ont des coups par volée ({ p } au 501, { f } au cricket) : toujours rejoués.
import { copie, suivant } from './outils.js'

const TRIPLES = Array.from({ length: 20 }, (_, i) => 20 - i)
const DOUBLES = [20, 16, 18, 12, 8, 10, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1]
const COUPS = [
  ...TRIPLES.map((n) => ({ v: n, nom: String(n) })), ...TRIPLES.map((n) => ({ v: n * 3, nom: `T${n}` })),
  { v: 25, nom: '25' }, { v: 50, nom: 'Bull' }, ...TRIPLES.map((n) => ({ v: n * 2, nom: `D${n}` })),
]
const FINS_DOUBLE = [...DOUBLES.map((n) => ({ v: n * 2, nom: `D${n}` })), { v: 50, nom: 'Bull' }]
const DEPARTS = [...COUPS.filter((c) => c.nom.startsWith('T')), { v: 50, nom: 'Bull' }, ...COUPS.filter((c) => c.v < 21)]
const FLECHETTES = 3

/** « T20 », « D16 », « Bull », « raté ». */
export function nomFleche([v, m]) {
  if (v === 0) return 'raté'
  if (v === 25) return m === 2 ? 'Bull' : '25'
  return `${['', 'D', 'T'][m - 1]}${v}`
}

/** Une façon de finir avec les fléchettes qui restent (« T20 T20 Bull »), ou null. */
export function finirAvec(reste, double = true, nb = FLECHETTES) {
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
  for (let n = 1; n <= nb; n++) { const fin = en(n, reste); if (fin) return fin }
  return null
}

/** Options : depart, sortie ('double' ou 'simple'), manches gagnantes. volee : les fléchettes du tour en cours, retirées du reste au fur et à mesure. */
export const x01 = {
  creer: ({ depart = 501 }, nb) => ({
    camps: Array.from({ length: nb }, () => ({ reste: depart, manches: 0, total: 0, volees: 0, fleches: 0, derniere: null })),
    ouvreur: 0, tour: 0, volee: [], fini: false, note: null,
  }),
  jouer(etat, { d, p }, { depart = 501, sortie = 'double', manches = 1 }) {
    const e = copie(etat)
    const c = e.camps[e.tour]
    const points = d ? d[0] * d[1] : p
    const deja = e.volee.reduce((s, [v, m]) => s + v * m, 0)
    const reste = c.reste - points
    const surDouble = d ? d[1] === 2 : Boolean(finirAvec(p))
    if (d) e.volee.push(d)
    c.fleches += d ? 1 : FLECHETTES
    e.note = null
    const finVolee = (texte) => {
      c.volees += 1
      c.derniere = texte ?? `${e.volee.map(nomFleche).join(', ')} : ${deja + points}`
      e.volee = []
    }
    if (reste < 0 || (sortie === 'double' && (reste === 1 || (reste === 0 && !surDouble)))) {
      c.reste += deja
      c.total -= deja
      finVolee('Trop, volée annulée')
      e.note = reste === 0 ? 'Il fallait finir sur un double : la volée ne compte pas.' : 'Trop : la volée ne compte pas.'
      e.tour = suivant(e.tour, e.camps.length)
      return e
    }
    c.total += points
    c.reste = reste
    if (reste > 0) {
      if (d && e.volee.length < FLECHETTES) return e
      finVolee()
      e.tour = suivant(e.tour, e.camps.length)
      return e
    }
    finVolee()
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

export const cricket = {
  creer: (_, nb) => ({
    camps: Array.from({ length: nb }, () => ({ points: 0, marques: Object.fromEntries(CIBLES.map((v) => [v, 0])) })),
    tour: 0, volee: [], fini: false,
  }),
  jouer(etat, { d, f = [d] }) {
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
    if (d) e.volee.push(d)
    if (e.fini || (d && e.volee.length < FLECHETTES)) return e
    e.volee = []
    e.tour = suivant(e.tour, e.camps.length)
    return e
  },
  cles: (e) => e.camps.map((c, i) => [e.fini && i === e.tour ? 1 : 0, c.points, Object.values(c.marques).reduce((a, b) => a + b, 0)]),
  scores: (e) => e.camps.map((c) => c.points),
}
