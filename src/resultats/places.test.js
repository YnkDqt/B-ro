import { describe, expect, it } from 'vitest'
import { campsDepuisPlaces, erreurPlaces, placesDe, rangsDeCompetition, texteRang } from './places.js'

describe('chacun pour soi', () => {
  it('rangs de compétition avec ex æquo', () => {
    expect(rangsDeCompetition([{ place: 1 }, { place: 1 }, { place: 2 }, { place: 3 }])).toEqual([1, 1, 3, 4])
    expect(rangsDeCompetition([{ place: 2 }, { place: 1 }, { place: 2 }])).toEqual([2, 1, 2])
  })
  it('victoire partagée à 3 au Monopoly', () => {
    const camps = campsDepuisPlaces([{ joueur: 'a', place: 1 }, { joueur: 'b', place: 1 }, { joueur: 'c', place: 1 }, { joueur: 'd', place: 2, score: 0 }])
    expect(camps.map((c) => c.rang)).toEqual([1, 1, 1, 4])
    expect(camps[3]).toEqual({ joueurs: ['d'], rang: 4, score: 0 })
  })
  it('contrôles', () => {
    expect(erreurPlaces([{ joueur: 'a', place: 1 }])).toMatch(/2 joueurs/)
    expect(erreurPlaces([{ joueur: 'a', place: 1 }, { joueur: 'a', place: 2 }])).toMatch(/double/)
    expect(erreurPlaces([{ joueur: 'a', place: 1 }, { joueur: '', place: 2 }])).toMatch(/Choisis/)
    expect(erreurPlaces([{ joueur: 'a', place: 1 }, { joueur: 'b', place: 1 }])).toBeNull()
  })
  it('relecture et libellés', () => {
    const r = { camps: [{ numero: 2, rang: 3, score: null, camp_joueurs: [{ joueur_id: 'b' }] }, { numero: 1, rang: 1, score: 5, camp_joueurs: [{ joueur_id: 'a' }] }] }
    expect(placesDe(r)).toEqual([{ joueur: 'a', place: 1, score: 5 }, { joueur: 'b', place: 3, score: null }])
    expect(texteRang(1, true)).toBe('1er ex æquo')
    expect(texteRang(3, false)).toBe('3e')
  })
})
