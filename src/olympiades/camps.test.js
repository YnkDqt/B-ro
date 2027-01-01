import { describe, expect, it } from 'vitest'
import { JEUX } from '../jeux/catalogue.js'
import { campsPrevus, comptable, depuisPersonnes, enPersonnes, nomCamp, sansAnimateur } from './camps.js'

const nom = (id) => ({ a: 'Léo', b: 'Karim', c: 'Julie' })[id]
const equipes = [{ nom: 'Rouges', joueurs: ['a', 'b'] }, { nom: 'Bleus', joueurs: ['c'] }]
const o = { participants: ['a', 'b', 'c'], equipes }
const jeu = (cle) => JEUX.find((j) => j.cle === cle)

describe('camps d’une épreuve', () => {
  it('nomme une équipe fixe au complet, sinon les gens', () => {
    expect([['b', 'a'], ['a'], ['c']].map((c) => nomCamp(c, equipes, nom))).toEqual(['Rouges', 'Léo', 'Julie'])
  })
  it('prévoit les camps selon le genre', () => {
    expect(['seul', 'equipes', 'melange'].map((genre) => campsPrevus({ genre }, o, null))).toEqual([[['a'], ['b'], ['c']], [['a', 'b'], ['c']], []])
    expect(campsPrevus({ genre: 'melange' }, o, [{ joueurs: ['a', 'c'], rang: 1 }])).toEqual([['a', 'c']])
  })
  it('écarte qui anime, sans changer le nom de son équipe', () => {
    const sans = sansAnimateur(o, { animateur: 'a' })
    expect(campsPrevus({ genre: 'seul' }, sans, null)).toEqual([['b'], ['c']])
    expect(nomCamp(['b'], sans.equipes, nom)).toBe('Karim')
    expect(sansAnimateur(o, { animateur: null })).toEqual(o)
  })
  it('passe par des noms à toucher, aller et retour', () => {
    const p = enPersonnes([['a', 'b'], ['c']], { joueurs: [{ id: 'a', couleur: 'rose' }] }, equipes, nom)
    expect(p).toEqual([{ id: 'a,b', nom: 'Rouges', couleur: 'rose' }, { id: 'c', nom: 'Julie', couleur: undefined }])
    expect(depuisPersonnes([{ joueurs: ['a,b'], rang: 1, score: null }])).toEqual([{ joueurs: ['a', 'b'], rang: 1, score: null }])
  })
  it('sait ce qui se compte en direct', () => {
    const solos = [['a'], ['b'], ['c']]
    expect([comptable(jeu('course'), 'seul', solos), comptable(jeu('belote'), 'seul', solos), comptable(jeu('belote'), 'equipes', [['a'], ['b']])]).toEqual([true, false, true])
    expect(comptable(jeu('course'), 'equipes', [['a', 'd'], ['b'], ['c']])).toBe(false)
  })
})
