import { describe, expect, it } from 'vitest'
import { ilYA, saisonDe } from './temps.js'

const m = new Date(2026, 11, 5, 15, 0)
describe('ilYA', () => {
  it('minutes, heures, hier, jours, date', () => {
    expect(ilYA(new Date(2026, 11, 5, 14, 48), m)).toBe('il y a 12 min')
    expect(ilYA(new Date(2026, 11, 5, 9, 0), m)).toBe('il y a 6 h')
    expect(ilYA(new Date(2026, 11, 4, 23, 0), m)).toBe('hier')
    expect(ilYA(new Date(2026, 11, 2, 12, 0), m)).toBe('il y a 3 jours')
    expect(ilYA(new Date(2026, 10, 20, 12, 0), m)).toMatch(/20 nov/)
  })
})
describe('saisonDe', () => {
  it('trimestre civil', () => {
    expect(saisonDe(m)).toBe('T4 2026')
    expect(saisonDe(new Date(2027, 0, 1))).toBe('T1 2027')
  })
})
