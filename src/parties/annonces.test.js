import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { finDeTour, tirage } from './annonces.js'
import { rejouer } from './moteurs/index.js'
import { enLettres, texteDe, TOUS } from './phrases.js'

/** Ce que dit la dernière fléchette d'une partie. */
const dire = (moteur, options, ...fleches) => {
  const partie = (n) => ({ moteur, options, camps: [['a'], ['b']], coups: fleches.slice(0, n).map((d) => ({ d })) })
  return finDeTour({ moteur, options, avant: rejouer(partie(fleches.length - 1)), apres: rejouer(partie(fleches.length)), coup: { d: fleches.at(-1) } })
}

describe('annonces', () => {
  it('attend la fin du tour, puis dit le total', () => {
    expect(dire('x01', {}, [20, 3], [20, 3])).toBeNull()
    expect(dire('x01', {}, [20, 3], [20, 3], [20, 3])).toEqual({ score: ['s-180'], mot: null, suite: [], public: 'folie' })
    expect(dire('x01', {}, [20, 3], [20, 3], [20, 1])).toEqual({ score: ['s-140'], mot: 'bravo', suite: [], public: 'ouais' })
    expect(dire('x01', {}, [20, 1], [0, 1], [5, 1])).toEqual({ score: ['s-25'], mot: 'pique', suite: [], public: null })
    expect(dire('x01', {}, [0, 1], [0, 1], [0, 1])).toEqual({ score: ['rien'], mot: 'pire', suite: [], public: 'oh' })
  })
  it('dit au suivant ce qu’il lui faut, s’il peut finir', () => {
    expect(dire('x01', { depart: 101 }, [20, 1], [20, 1], [20, 1]).suite).toEqual(['r-101'])
    expect(dire('x01', { depart: 169 }, [20, 1], [20, 1], [20, 1]).suite).toEqual([])
    expect(dire('x01', { depart: 40 }, [20, 1], [19, 1])).toEqual({ score: ['trop'], mot: null, suite: ['r-40'], public: 'oh' })
  })
  it('reconnaît une manche et un match', () => {
    expect(dire('x01', { depart: 40 }, [20, 2])).toEqual({ score: ['match'], mot: null, suite: [], public: 'folie' })
    expect(dire('x01', { depart: 40, manches: 2 }, [20, 2]).score).toEqual(['manche'])
  })
  it('annonce les marques du cricket', () => {
    expect(dire('cricket', {}, [20, 3], [20, 1], [0, 1])).toEqual({ score: ['m-4'], mot: 'pique', suite: [], public: null })
    expect(dire('cricket', {}, [20, 3], [19, 3], [18, 3]).public).toBe('folie')
  })
  it('passe toutes les phrases avant d’en répéter une', () => {
    const tirer = tirage(8)
    const tour = Array.from({ length: 8 }, tirer)
    expect(new Set(tour).size).toBe(8)
    expect(tirer()).not.toBe(tour.at(-1))
  })
})

describe('phrases', () => {
  it('écrit les nombres en anglais', () => {
    expect([7, 13, 40, 85, 100, 101, 180].map(enLettres)).toEqual(['seven', 'thirteen', 'forty', 'eighty-five', 'one hundred', 'one hundred and one', 'one hundred and eighty'])
  })
  it('a un texte et un son par phrase, dans les deux voix', () => {
    expect(TOUS.filter((id) => !texteDe(id))).toEqual([])
    expect(['homme', 'femme'].flatMap((v) => TOUS.filter((id) => !existsSync(`public/voix/${v}/${id}.mp3`)).map((id) => `${v}/${id}`))).toEqual([])
  })
})
