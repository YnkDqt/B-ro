import { describe, expect, it } from 'vitest'
import { chacunPourSoi } from './jeux.js'

const resultats = [{ discipline_id: '2', joue_le: '2026-12-02', camps: [1, 2, 3] }, { discipline_id: '1', joue_le: '2026-12-01', camps: [1, 2] }]

describe('jeux', () => {
  it('retient la dernière façon de jouer, sinon celle du jeu', () => {
    expect(chacunPourSoi({ id: '2', nom: 'Belote' }, resultats)).toBe(true)
    expect(chacunPourSoi({ id: '1', nom: 'Uno' }, resultats)).toBe(false)
    expect(chacunPourSoi({ id: 'idee:monopoly', nom: 'Monopoly' }, resultats)).toBe(true)
    expect(chacunPourSoi({ id: '9', nom: 'Bowling' }, resultats)).toBe(true)
    expect(chacunPourSoi({ id: '9', nom: 'Jeu maison' }, resultats)).toBe(false)
  })
})
