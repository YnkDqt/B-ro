import { describe, expect, it } from 'vitest'
import { annoncer } from './echanges.js'
import { finirAvec, nomFleche } from './flechettes.js'
import { campsFinaux, rejouer, scoresDe } from './index.js'
import { carreaux, debout } from './lancers.js'
import { pointsBelote, pointsSkyjo, pointsTarot, pointsUno } from './manches.js'

const p = (moteur, coups, options = {}, nb = 2) => ({ moteur, options, camps: Array.from({ length: nb }, (_, i) => [`j${i}`]), coups })
const pts = (s, c = 0) => Array(s).fill({ c })

describe('x01', () => {
  it('finit sur un double, sinon la volée ne compte pas', () => {
    const e = rejouer(p('x01', [{ p: 180 }, { p: 60 }, { p: 180 }, { p: 60 }, { p: 140 }, { p: 60 }, { p: 141 }], { depart: 501 }))
    expect([e.camps[0].reste, e.fini]).toEqual([0, true])
    expect(rejouer(p('x01', [{ p: 180 }, { p: 0 }, { p: 120 }], { depart: 301 })).camps[0].reste).toBe(121)
    expect(rejouer(p('x01', [{ p: 180 }, { p: 0 }, { p: 180 }], { depart: 301 })).camps[0].reste).toBe(121)
    expect(rejouer(p('x01', [{ p: 180 }, { p: 0 }, { p: 121 }], { depart: 301, sortie: 'simple' })).fini).toBe(true)
  })
  it('refuse une fin impossible sur un double', () => {
    const e = rejouer(p('x01', [{ p: 132 }, { p: 0 }, { p: 169 }], { depart: 301 }))
    expect([e.camps[0].reste, e.fini]).toEqual([169, false])
  })
  it('enchaîne les manches et change d’ouvreur', () => {
    const e = rejouer(p('x01', [{ p: 40 }], { depart: 40, manches: 2 }))
    expect([e.camps[0].manches, e.camps[0].reste, e.tour, e.fini]).toEqual([1, 40, 1, false])
  })
  it('propose une fin', () => {
    expect(finirAvec(170)).toEqual(['T20', 'T20', 'Bull'])
    expect(finirAvec(100)).toEqual(['T20', 'D20'])
    expect(finirAvec(60)).toEqual(['20', 'D20'])
    expect([169, 168, 166, 165, 163, 162, 159, 1].map((r) => finirAvec(r))).toEqual(Array(8).fill(null))
    for (let r = 2; r <= 158; r++) expect(finirAvec(r), String(r)).not.toBeNull()
  })
  it('compte fléchette par fléchette, en direct', () => {
    const tir = (...f) => f.map((d) => ({ d }))
    const e = rejouer(p('x01', tir([20, 3], [20, 1]), { depart: 501 }))
    expect([e.camps[0].reste, e.tour, e.volee.map(nomFleche)]).toEqual([421, 0, ['T20', '20']])
    const suite = rejouer(p('x01', tir([20, 3], [20, 1], [0, 1]), { depart: 501 }))
    expect([suite.tour, suite.volee, suite.camps[0].derniere]).toEqual([1, [], 'T20, 20, raté : 80'])
  })
  it('annule toute la volée si une fléchette dépasse', () => {
    const tir = (...f) => f.map((d) => ({ d }))
    const e = rejouer(p('x01', tir([10, 1], [20, 3]), { depart: 40 }))
    expect([e.camps[0].reste, e.camps[0].total, e.tour, e.volee]).toEqual([40, 0, 1, []])
    expect(rejouer(p('x01', tir([20, 1], [20, 1]), { depart: 40 })).note).toMatch('double')
    expect(rejouer(p('x01', tir([20, 1], [10, 2]), { depart: 40 })).fini).toBe(true)
    expect(rejouer(p('x01', tir([25, 2]), { depart: 50 })).fini).toBe(true)
  })
  it('arrêté en route : un gagnant, mais pas de score qui dirait 0 à 0', () => {
    const fin = campsFinaux(p('x01', [{ d: [20, 3] }], { depart: 501 }))
    expect(fin.map((c) => [c.rang, c.score])).toEqual([[1, null], [2, null]])
  })
  it('propose une fin avec les fléchettes qui restent', () => {
    expect(finirAvec(100, true, 1)).toBeNull()
    expect(finirAvec(100, true, 2)).toEqual(['T20', 'D20'])
  })
})

describe('cricket', () => {
  it('ferme, marque, et gagne avec autant de points ou plus', () => {
    const e = rejouer(p('cricket', [{ f: [[20, 3], [20, 3], [19, 3]] }, { f: [[20, 1]] }]))
    expect(e.camps[0].points).toBe(60)
    const tout = [{ f: [[20, 3], [19, 3], [18, 3]] }, { f: [] }, { f: [[17, 3], [16, 3], [15, 3]] }, { f: [] }, { f: [[25, 2], [25, 1]] }]
    expect(rejouer(p('cricket', tout)).fini).toBe(true)
  })
  it('se remplit fléchette par fléchette', () => {
    const e = rejouer(p('cricket', [{ d: [20, 3] }, { d: [20, 2] }]))
    expect([e.camps[0].points, e.tour, e.volee.length]).toEqual([40, 0, 2])
    expect(rejouer(p('cricket', [{ d: [20, 3] }, { d: [20, 2] }, { d: [0, 1] }])).tour).toBe(1)
  })
  it('ne marque plus quand tout le monde a fermé', () => {
    expect(rejouer(p('cricket', [{ f: [[20, 3]] }, { f: [[20, 3]] }, { f: [[20, 3]] }])).camps[0].points).toBe(0)
  })
})

describe('échanges', () => {
  const ping = { cible: 11, ecart: 2, manches: 3, service: '2', changement: 5 }
  it('demande deux points d’écart et alterne le service', () => {
    const dix = [...pts(10, 0), ...pts(10, 1)]
    expect(rejouer(p('echanges', [...dix, { c: 0 }], ping)).manches).toEqual([0, 0])
    expect(rejouer(p('echanges', [...dix, { c: 0 }, { c: 0 }], ping)).manches).toEqual([1, 0])
    expect([1, 2, 3, 4].map((n) => rejouer(p('echanges', pts(n), ping)).service)).toEqual([0, 1, 1, 0])
    expect([20, 21, 22].map((n) => rejouer(p('echanges', [...dix, { c: 0 }, { c: 1 }].slice(0, n), ping)).service)).toEqual([0, 1, 0])
  })
  it('respecte le plafond du badminton', () => {
    const bad = { cible: 15, ecart: 2, plafond: 21, manches: 2, service: 'gagnant' }
    const vingt = Array.from({ length: 40 }, (_, i) => ({ c: i % 2 }))
    expect(rejouer(p('echanges', [...vingt, { c: 1 }], bad)).sets).toEqual([[20, 21]])
  })
  it('compte une mène de pétanque', () => {
    const x = p('echanges', [{ c: 0, n: 6 }, { c: 1, n: 2 }, { c: 0, n: 6 }, { c: 0, n: 3 }], { cible: 13 })
    expect(campsFinaux(x)).toEqual([{ joueurs: ['j0'], rang: 1, score: 15 }, { joueurs: ['j1'], rang: 2, score: 2 }])
  })
})

describe('tennis', () => {
  it('annonce avantage, ou finit au point décisif', () => {
    const egal = [...pts(3, 0), ...pts(3, 1)]
    expect(annoncer(rejouer(p('tennis', [...egal, { c: 1 }])))).toEqual(['40', 'Av.'])
    expect(rejouer(p('tennis', [...egal, { c: 1 }], { egalite: 'or' })).jeux).toEqual([0, 1])
  })
  it('joue un jeu décisif à 6 partout', () => {
    const jeux = Array.from({ length: 12 }, (_, i) => pts(4, i % 2)).flat()
    const e = rejouer(p('tennis', jeux))
    expect([e.decisif, e.service]).toEqual([true, 0])
    expect([1, 2, 3].map((n) => rejouer(p('tennis', [...jeux, ...pts(n)])).service)).toEqual([1, 1, 0])
    expect(rejouer(p('tennis', [...jeux, ...pts(7)])).sets).toEqual([[7, 6]])
  })
})

describe('manches', () => {
  it('double au Skyjo', () => {
    expect(pointsSkyjo({ pts: [10, 10, 30], ferme: 0 })).toEqual([20, 10, 30])
    expect(pointsSkyjo({ pts: [5, 10], ferme: 0 })).toEqual([5, 10])
    expect(pointsSkyjo({ pts: [-2, -5], ferme: 0 })).toEqual([-2, -5])
  })
  it('donne les cartes des autres au gagnant du Uno', () => expect(pointsUno({ pts: [0, 25, 50], ferme: 0 })).toEqual([75, 0, 0]))
  it('compte la belote', () => {
    expect(pointsBelote({ preneur: 0, points: 100 }).pts).toEqual([100, 62])
    expect(pointsBelote({ preneur: 0, points: 70 }).pts).toEqual([0, 162])
    expect(pointsBelote({ preneur: 0, points: 70, belote: 0 }).pts).toEqual([20, 162])
    expect(pointsBelote({ preneur: 0, points: 75, belote: 0 }).pts).toEqual([95, 87])
    expect(pointsBelote({ preneur: 1, points: 162, capot: 1 }).pts).toEqual([0, 252])
    expect(pointsBelote({ preneur: 0, points: 81 })).toEqual({ pts: [0, 81], enJeu: 81, mot: 'Litige' })
    expect(pointsBelote({ preneur: 1, points: 90 }, 81).pts).toEqual([72, 171])
  })
  it('compte le tarot, toujours à somme nulle', () => {
    expect(pointsTarot({ preneur: 0, contrat: 2, bouts: 2, points: 49 }, 4).pts).toEqual([198, -66, -66, -66])
    expect(pointsTarot({ preneur: 1, contrat: 1, bouts: 1, points: 46, petit: 'attaque', poignee: 20 }, 4).pts).toEqual([40, -120, 40, 40])
    expect(pointsTarot({ preneur: 0, appele: 2, contrat: 1, bouts: 3, points: 36 }, 5).pts).toEqual([50, -25, 25, -25, -25])
  })
  it('s’arrête à la cible, au plus petit score', () => {
    const x = p('manches', [{ pts: [50, 66, 3] }, { pts: [1, 0, 2] }], { cible: 66, strict: true, sens: 'min' }, 3)
    expect(rejouer(x).fini).toBe(false)
    const fin = { ...x, coups: [...x.coups, { pts: [0, 1, 0] }] }
    expect(campsFinaux(fin).map((c) => [c.rang, c.score])).toEqual([[2, 51], [3, 67], [1, 5]])
  })
})

describe('mölkky, yams, bowling', () => {
  it('retombe à 25, élimine après trois ratés', () => {
    const x = (q) => rejouer(p('molkky', q.map((n) => ({ q: n }))))
    expect(x([12, 1, 12, 1, 12, 1, 12, 1, 12]).camps[0].points).toBe(25)
    expect(x([0, 1, 0, 1, 0])).toMatchObject({ fini: true, camps: [{ dehors: true }, { points: 2 }] })
  })
  it('ajoute 35 points à partir de 63', () => {
    const haut = [3, 6, 9, 12, 15, 18].map((v, i) => ({ k: `n${i + 1}`, v }))
    expect(scoresDe(p('yams', haut, {}, 1))).toEqual([98])
    expect(scoresDe(p('yams', [{ k: 'yams', v: 50 }, { k: 'n1', v: 5, prime: true }], {}, 1))).toEqual([155])
  })
  it('compte le bowling', () => {
    const score = (b) => scoresDe(p('bowling', b.map((q) => ({ q })), {}, 1))[0]
    expect(score(Array(12).fill(10))).toBe(300)
    expect(score(Array(21).fill(5))).toBe(150)
    expect(score([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1])).toBe(167)
    expect(rejouer(p('bowling', Array(12).fill({ q: 10 }), {}, 1)).fini).toBe(true)
    expect([[7], [10], [...Array(9).fill(10), 10, 4], [...Array(9).fill(10), 3, 7]].map(debout)).toEqual([3, 10, 6, 10])
    expect(carreaux([10, 3]).map((c) => c.cumul)).toEqual([null, null])
  })
})
