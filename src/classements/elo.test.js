import { describe, expect, it } from 'vitest'
import { moyenne, texteDelta, variationsElo } from './elo.js'

describe('variationsElo', () => {
  it('match équilibré : ±16', () => {
    expect(variationsElo([{ moy: 1000, rang: 1 }, { moy: 1000, rang: 2 }])).toEqual([16, -16])
  })
  it('favori qui gagne prend moins', () => {
    const [g, p] = variationsElo([{ moy: 1200, rang: 1 }, { moy: 1000, rang: 2 }])
    expect(g).toBeCloseTo(7.69, 2)
    expect(p).toBeCloseTo(-7.69, 2)
  })
  it('égalité entre égaux : 0', () => {
    expect(variationsElo([{ moy: 1000, rang: 1 }, { moy: 1000, rang: 1 }])).toEqual([0, 0])
  })
  it('3 camps : moyenne des duels', () => {
    const v = variationsElo([{ moy: 1000, rang: 1 }, { moy: 1000, rang: 2 }, { moy: 1000, rang: 3 }])
    expect(v).toEqual([16, 0, -16])
  })
})

describe('outils', () => {
  it('moyenne et texte', () => {
    expect(moyenne([1048, 986])).toBe(1017)
    expect(moyenne([])).toBe(1000)
    expect(texteDelta(14.4)).toBe('+14')
    expect(texteDelta(-15.6)).toBe('−16')
    expect(texteDelta(0.2)).toBe('=')
  })
})
