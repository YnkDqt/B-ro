import { describe, expect, it } from 'vitest'
import { phraseEnjeu } from './enjeux.js'

const nom = (id) => ({ m: 'toi', l: 'Léo', k: 'Karim' })[id]
const camps = (...rangs) => ['l', 'm', 'k'].map((id, i) => ({ rang: rangs[i], joueurs: [id] }))

describe('enjeu d’une partie', () => {
  it('dit qui choisit, qui paye, qui a un gage', () => {
    expect(phraseEnjeu({ genre: 'chambres' }, camps(1, 2, 3), nom)).toBe('Choix des chambres : Léo, puis toi, puis Karim.')
    expect(phraseEnjeu({ genre: 'chambres' }, camps(1, 1, 3), nom)).toBe('Choix des chambres : Léo et toi, puis Karim. À égalité, tirez au sort.')
    expect(phraseEnjeu({ genre: 'addition', gage: 'Payer l’addition' }, camps(1, 2, 2), nom)).toBe('L’addition est pour toi et Karim.')
    expect(phraseEnjeu({ genre: 'gage', gage: 'Faire la vaisselle' }, camps(1, 2, 3), nom)).toBe('Gage pour Karim : faire la vaisselle.')
  })
  it('ne doit rien à égalité, ni sans enjeu', () => {
    expect(phraseEnjeu({ genre: 'gage', gage: 'X y' }, camps(1, 1, 1), nom)).toBe('Tout le monde à égalité : personne ne doit rien.')
    expect(phraseEnjeu(null, camps(1, 2, 3), nom)).toBe(null)
  })
})
