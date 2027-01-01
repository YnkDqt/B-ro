import { describe, expect, it } from 'vitest'
import { debutSaison, finSaison, nomSaison } from './saison.js'

const m = new Date(2026, 10, 5, 15)
const fin = (s, d = m) => finSaison(s, d)?.toDateString() ?? null

describe('durée de la saison', () => {
  it('un an', () => {
    expect([debutSaison('annee', m), fin('annee'), nomSaison('annee', '2026-01-01')]).toEqual(['2026-01-01', new Date(2026, 11, 31).toDateString(), '2026'])
  })
  it('trois mois', () => {
    expect([debutSaison('trimestre', m), fin('trimestre'), nomSaison('trimestre', '2026-10-01')]).toEqual(['2026-10-01', new Date(2026, 11, 31).toDateString(), 'T4 2026'])
    expect([debutSaison('trimestre', new Date(2027, 0, 1)), fin('trimestre', new Date(2027, 0, 1))]).toEqual(['2027-01-01', new Date(2027, 2, 31).toDateString()])
  })
  it('sans fin', () => {
    expect([debutSaison('jamais', m), fin('jamais')]).toEqual(['2000-01-01', null])
  })
})
