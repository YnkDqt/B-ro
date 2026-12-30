import { describe, expect, it } from 'vitest'
import { chacunPourSoi, jeuxProposes } from './jeux.js'

const d = (id, nom, plus = {}) => ({ id, nom, mode: 'match', archivee: false, ...plus })
const resultats = [{ discipline_id: '2', joue_le: '2026-12-02', camps: [1, 2, 3] }, { discipline_id: '1', joue_le: '2026-12-01', camps: [1, 2] }]

describe('jeux proposés', () => {
  it('dernier joué d’abord, idées ensuite, sans doublon ni archivé', () => {
    const jeux = jeuxProposes([d('1', 'Babyfoot'), d('2', 'Uno'), d('3', 'monopoly', { archivee: true }), d('4', '5 km', { mode: 'performance' })], resultats)
    expect(jeux.map((j) => j.nom)).toEqual(['Uno', 'Babyfoot', 'Mario Kart', 'Pétanque', 'Cartes'])
  })
  it('retient la dernière façon de jouer', () => {
    expect(chacunPourSoi({ id: '2', nom: 'Uno' }, resultats)).toBe(true)
    expect(chacunPourSoi({ id: '1', nom: 'Babyfoot' }, resultats)).toBe(false)
    expect(chacunPourSoi({ id: 'idee:Monopoly', nom: 'Monopoly' }, resultats)).toBe(true)
  })
})
