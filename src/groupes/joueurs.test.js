import { describe, expect, it } from 'vitest'
import { enumerer, joueursActifs, lireNoms, nommer } from './joueurs.js'

const groupe = { joueurs: [{ id: 'a', nom: 'Alex', actif: true }, { id: 'm', nom: 'Ynk', actif: true }, { id: 'p', nom: 'Paul', actif: false }] }

describe('joueurs', () => {
  it('moi d’abord, sans les partis', () => expect(joueursActifs(groupe, 'm').map((j) => j.id)).toEqual(['m', 'a']))
  it('dit « toi »', () => {
    expect(['m', 'a', 'x'].map(nommer(groupe, 'm'))).toEqual(['toi', 'Alex', 'Quelqu’un'])
  })
  it('énumère', () => {
    expect(enumerer(['A'])).toBe('A')
    expect(enumerer(['A', 'B', 'C'])).toBe('A, B et C')
  })
  it('lit une liste de noms', () => expect(lireNoms(' Léo, karim ;Karim\nJulie  B,,')).toEqual(['Léo', 'karim', 'Julie B']))
})
