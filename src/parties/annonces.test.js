import { describe, expect, it } from 'vitest'
import { finDeTour, PIQUES, tirage } from './annonces.js'
import { rejouer } from './moteurs/index.js'

/** Ce que dit la dernière fléchette d'une partie. */
const dire = (moteur, options, ...fleches) => {
  const partie = (n) => ({ moteur, options, camps: [['a'], ['b']], coups: fleches.slice(0, n).map((d) => ({ d })) })
  return finDeTour({ moteur, avant: rejouer(partie(fleches.length - 1)), apres: rejouer(partie(fleches.length)), coup: { d: fleches.at(-1) } })
}

describe('annonces', () => {
  it('attend la fin du tour, puis dit le total', () => {
    expect(dire('x01', {}, [20, 3], [20, 3])).toBeNull()
    expect(dire('x01', {}, [20, 3], [20, 3], [20, 3])).toEqual({ score: '180!', rates: 0 })
    expect(dire('x01', {}, [20, 1], [0, 1], [5, 1])).toEqual({ score: '25!', rates: 1 })
    expect(dire('x01', {}, [0, 1], [0, 1], [0, 1])).toEqual({ score: 'No score.', rates: 3 })
  })
  it('reconnaît une volée annulée et une fin', () => {
    expect(dire('x01', { depart: 40 }, [20, 1], [19, 1]).score).toBe('Bust! No score.')
    expect(dire('x01', { depart: 40 }, [20, 2]).score).toBe('Game shot, and the match!')
    expect(dire('x01', { depart: 40, manches: 2 }, [20, 2]).score).toBe('Game shot!')
  })
  it('annonce les marques du cricket', () => {
    expect(dire('cricket', {}, [20, 3], [20, 1], [0, 1])).toEqual({ score: '4 marks. 20 points.', rates: 1 })
    expect(dire('cricket', {}, [20, 1], [0, 1], [0, 1])).toEqual({ score: '1 mark.', rates: 2 })
  })
  it('passe toutes les phrases avant d’en répéter une', () => {
    const tirer = tirage(PIQUES)
    const tour = PIQUES.map(tirer)
    expect(new Set(tour).size).toBe(PIQUES.length)
    expect(tirer()).not.toBe(tour.at(-1))
  })
})
