import { describe, expect, it } from 'vitest'
import { faireEquipes, melanger } from './tirage.js'

const ids = ['a', 'b', 'c', 'd', 'e']
const points = { a: 1200, b: 1180, c: 820, d: 800, e: 1000 }

describe('tirage au sort', () => {
  it('garde tout le monde', () => {
    expect(melanger(ids).sort()).toEqual(ids)
    const [x, y] = faireEquipes(ids)
    expect([x.length, y.length]).toEqual([3, 2])
    expect([...x, ...y].sort()).toEqual(ids)
  })
  it('donne sa chance à chacun', () => {
    const premiers = new Set(Array.from({ length: 200 }, () => melanger(ids)[0]))
    expect(premiers.size).toBe(5)
  })
  it('équilibre les niveaux', () => {
    for (let i = 0; i < 20; i++) {
      const [x, y] = faireEquipes(['a', 'b', 'c', 'd'], (id) => points[id])
      const total = (e) => e.reduce((s, id) => s + points[id], 0)
      expect(Math.abs(total(x) - total(y))).toBe(0)
    }
    expect(faireEquipes(ids, (id) => points[id]).map((e) => e.length)).toEqual([3, 2])
  })
  it('supporte une personne seule', () => expect(faireEquipes(['a'])).toEqual([['a'], []]))
})
