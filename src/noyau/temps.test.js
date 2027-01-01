import { describe, expect, it } from 'vitest'
import { dateCorrigee, dateCourte, ilYA, jourLocal, titreJour } from './temps.js'

const m = new Date(2026, 11, 5, 15, 0)
describe('titreJour', () => {
  it('aujourd’hui, hier, puis le jour', () => {
    const t = (...d) => titreJour(new Date(...d), m)
    expect([t(2026, 11, 5, 1), t(2026, 11, 4, 23), t(2026, 10, 28, 12), t(2025, 11, 28)]).toEqual(['Aujourd’hui', 'Hier', 'Samedi 28 novembre', 'Dimanche 28 décembre 2025'])
  })
})

describe('dateCorrigee', () => {
  it('ne change rien le même jour, sinon midi ce jour-là, ou maintenant pour aujourd’hui', () => {
    const avant = new Date(2026, 11, 5, 15, 0).toISOString()
    expect(dateCorrigee('2026-12-05', avant)).toBeNull()
    expect(dateCorrigee('2026-12-04', avant)).toBe(new Date(2026, 11, 4, 12).toISOString())
    expect(jourLocal(new Date(dateCorrigee(jourLocal(), '2020-01-01T12:00:00Z')))).toBe(jourLocal())
  })
})

describe('ilYA', () => {
  it('minutes, heures, hier, jours, date', () => {
    expect(ilYA(new Date(2026, 11, 5, 14, 48), m)).toBe('il y a 12 min')
    expect(ilYA(new Date(2026, 11, 5, 9, 0), m)).toBe('il y a 6 h')
    expect(ilYA(new Date(2026, 11, 4, 23, 0), m)).toBe('hier')
    expect(ilYA(new Date(2026, 11, 2, 12, 0), m)).toBe('il y a 3 jours')
    expect(ilYA(new Date(2026, 10, 20, 12, 0), m)).toMatch(/20 nov/)
  })
})
describe('jourLocal', () => {
  it('au format des champs date', () => {
    expect(jourLocal(m)).toBe('2026-12-05')
  })
})

describe('dateCourte', () => {
  it('ajoute l’année seulement si elle change', () => {
    const m = new Date('2026-12-05T12:00:00')
    expect(dateCourte('2026-12-12T10:00:00', m)).not.toMatch(/2026/)
    expect(dateCourte('2027-01-02T10:00:00', m)).toMatch(/2027/)
  })
})
