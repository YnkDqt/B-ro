import { describe, expect, it } from 'vitest'
import { bravoMatch, ordreArrivee, phrasePour } from './phrases.js'
import { ecrireScore, penche, tempsMelanges } from './scores.js'

const camp = (numero, rang, score, joueur) => ({ numero, rang, score, camp_joueurs: [{ joueur_id: joueur }] })
const nom = (id) => ({ a: 'Léo', b: 'Karim', c: 'Alex' })[id]
const course = { camps: [camp(1, 2, 3250, 'a'), camp(2, 1, 3150, 'b'), camp(3, 3, null, 'c')] }

describe('scores', () => {
  it('écrit des points ou un temps', () => {
    expect([ecrireScore(11, false), ecrireScore(3150, true), ecrireScore(null, true)]).toEqual([11, '52:30', null])
  })
  it('penche selon l’écart', () => {
    expect([penche(10, 8, false), penche(10, 0, false), penche(3600, 3960, true), penche(100, 400, true)]).toEqual([4.4, 16, 10, 16])
  })
  it('repère un temps qui contredit l’ordre', () => {
    expect(tempsMelanges([{ rang: 1, score: 60 }, { rang: 2, score: 50 }])).toBe(true)
    expect(tempsMelanges([{ rang: 1, score: 60 }, { rang: 2, score: null }, { rang: 3, score: 61 }])).toBe(false)
  })
  it('raconte une course avec ses temps', () => {
    expect(ordreArrivee(course, nom, true)).toBe('1. Karim en\u00a052:30, 2. Léo en\u00a054:10, 3. Alex')
    expect(phrasePour({ camps: course.camps.slice(0, 2) }, 'a', nom, true)).toBe('tu as perdu 52:30 à 54:10 contre Karim')
    const groupe = { joueurs: ['a', 'b'].map((id) => ({ id, nom: nom(id) })) }
    expect(bravoMatch({ camps: [{ rang: 1, score: 3150, joueurs: ['b'] }, { rang: 2, score: 3250, joueurs: ['a'] }], groupe, temps: true }).gros).toBe('52:30')
  })
})
