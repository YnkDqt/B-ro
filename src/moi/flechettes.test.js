import { describe, expect, it } from 'vitest'
import { historiqueFlechettes } from './flechettes.js'

const T20 = [20, 3]
const partie = (id, camps, options, ...fleches) => ({ resultat_id: id, etat: { moteur: 'x01', nom: '301', options, camps, coups: fleches.map((d) => ({ d })) } })
const resultats = [{ id: 'r1', joue_le: '2026-12-01' }, { id: 'r2', joue_le: '2026-11-01' }]

describe('historique des fléchettes', () => {
  it('calcule moyenne, meilleur tour, 180 et plus haute fin', () => {
    const p = partie('r1', [['a'], ['b']], { depart: 220 }, T20, T20, T20, [1, 1], [1, 1], [1, 1], [20, 2])
    const h = historiqueFlechettes({ parties: [p], resultats, ids: new Set(['a']) })
    expect(h).toMatchObject({ nb: 1, moyenne: 165, meilleur: 180, cents: 1, max: 1, sortie: 40 })
    expect(historiqueFlechettes({ parties: [p], resultats, ids: new Set(['b']) })).toMatchObject({ moyenne: 3, sortie: null })
  })
  it('compte une volée annulée comme zéro, avec ses fléchettes', () => {
    const p = partie('r1', [['a'], ['b']], { depart: 61 }, [20, 1], [20, 1], [20, 1], [1, 1], [1, 1], [1, 1])
    expect(historiqueFlechettes({ parties: [p], resultats, ids: new Set(['a']) })).toMatchObject({ moyenne: 0, meilleur: 0 })
  })
  it('en équipe, ne garde que mes tours', () => {
    const p = partie('r1', [['a', 'c'], ['b']], { depart: 501 }, T20, T20, T20, [1, 1], [1, 1], [1, 1], [5, 1], [5, 1], [5, 1])
    expect(historiqueFlechettes({ parties: [p], resultats, ids: new Set(['a']) }).moyenne).toBe(180)
    expect(historiqueFlechettes({ parties: [p], resultats, ids: new Set(['c']) }).moyenne).toBe(15)
  })
  it('range par date et ignore les matchs non confirmés, les autres jeux et les autres joueurs', () => {
    const tour = [[20, 1], [20, 1], [20, 1]]
    const parties = [partie('r1', [['a'], ['b']], {}, ...tour), partie('r2', [['a2'], ['b']], {}, T20, T20, T20), partie('r9', [['a'], ['b']], {}, ...tour), { resultat_id: 'r1', etat: { moteur: 'cricket', camps: [['a']], coups: [] } }]
    const h = historiqueFlechettes({ parties, resultats, ids: new Set(['a', 'a2']) })
    expect(h.matchs.map((m) => [m.id, m.moyenne])).toEqual([['r2', 180], ['r1', 60]])
    expect(historiqueFlechettes({ parties, resultats, ids: new Set(['z']) })).toBeNull()
  })
})
