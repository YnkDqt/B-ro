import { describe, expect, it } from 'vitest'
import { campDe, deroule } from './deroule.js'

const p = (moteur, coups, options = {}) => ({ moteur, options, camps: [['a'], ['b']], coups })
const tirs = (...f) => f.map((d) => ({ d }))
const colonne = (d, i) => d.lignes.map((l) => l.cases[i] && [l.cases[i].gros, l.cases[i].mot].filter(Boolean).join(' '))

describe('deroule', () => {
  it('501 : points du tour, reste et fléchettes', () => {
    const d = deroule(p('x01', tirs([20, 3], [5, 1], [0, 1], [20, 1], [20, 1], [20, 1], [20, 3], [20, 3], [0, 1]), { depart: 185, sortie: 'double' }))
    expect(colonne(d, 0)).toEqual(['65 reste 120', 'Trop reste 120'])
    expect(d.lignes[0].cases[0].petit).toBe('T20, 5, raté')
    expect(d.resumes[1]).toBe('restait 125, moyenne 45,0, meilleur tour 60')
  })
  it('501 : fin sur un double et manches', () => {
    const d = deroule(p('x01', tirs([20, 1], [19, 1], [1, 1], [0, 1], [0, 1], [20, 2]), { depart: 40, sortie: 'double' }))
    expect(colonne(d, 0)).toEqual(['Trop reste 40', '40 reste 0'])
    expect(d.resumes[0]).toBe('fini en 3 fléchettes, moyenne 40,0, meilleur tour 40')
    expect(deroule(p('x01', tirs([20, 2], [20, 2]), { depart: 40, manches: 2 })).lignes.map((l) => l.titre)).toEqual(['1.1', '2.1'])
  })
  it('garde le tour interrompu, et relit les anciennes parties', () => {
    expect(colonne(deroule(p('x01', tirs([20, 1]))), 0)).toEqual(['20 reste 481'])
    expect(colonne(deroule(p('x01', [{ p: 100 }, { p: 60 }])), 1)).toEqual(['60 reste 441'])
  })
  it('les autres jeux', () => {
    expect(colonne(deroule(p('cricket', tirs([20, 3], [20, 1], [0, 1]))), 0)).toEqual(['T20, 20, raté 20 points'])
    expect(colonne(deroule(p('echanges', [{ c: 0 }, { c: 0 }, { c: 1 }], { cible: 2, manches: 2 })), 1)).toEqual(['0', '1'])
    expect(colonne(deroule(p('tennis', Array(4).fill({ c: 0 }))), 0)).toEqual(['1'])
    expect(colonne(deroule(p('manches', [{ pts: [5, -2] }, { pts: [1, 3] }])), 1)).toEqual(['−2 total −2', '+3 total 1'])
    expect(deroule(p('manches', [{ pts: [5, 3] }], { lignes: ['Trésor'], tours: 1 })).lignes[0].titre).toBe('Trésor')
    expect(colonne(deroule(p('molkky', [{ q: 12 }, { q: 0 }])), 1)).toEqual(['Raté total 0'])
    expect(colonne(deroule(p('bowling', [{ q: 10 }, { q: 3 }, { q: 7 }])), 1)).toEqual(['3 /'])
    expect(deroule(p('yams', [{ k: 'n1', v: 3 }])).lignes[0]).toEqual({ titre: 'Les 1', cases: [{ gros: '3' }, null] })
  })
  it('retrouve le camp, même si l’ordre des joueurs a changé', () => {
    const partie = { camps: [['a', 'b'], ['c']] }
    expect([campDe(partie, ['b', 'a']), campDe(partie, ['c', 'a'])]).toEqual([0, -1])
  })
})
