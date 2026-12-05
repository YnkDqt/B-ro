import { describe, expect, it } from 'vitest'
import { afficherValeur, lireValeur } from './valeurs.js'

describe('lireValeur', () => {
  it('temps', () => {
    expect(lireValeur('21:48', 'temps')).toBe(1308)
    expect(lireValeur('1:02:03', 'temps')).toBe(3723)
    expect(lireValeur('9,58', 'temps')).toBe(9.58)
    expect(lireValeur('1:75', 'temps')).toBeNull()
    expect(lireValeur('abc', 'temps')).toBeNull()
    expect(lireValeur('', 'temps')).toBeNull()
  })
  it('points', () => {
    expect(lireValeur('184 320 000', 'points')).toBe(184320000)
    expect(lireValeur('12:00', 'points')).toBeNull()
  })
})

describe('afficherValeur', () => {
  it('temps', () => {
    expect(afficherValeur(1308, 'temps')).toBe('21:48')
    expect(afficherValeur(3723, 'temps')).toBe('1:02:03')
    expect(afficherValeur(9.58, 'temps')).toBe('9,58 s')
    expect(afficherValeur('75.5', 'temps')).toBe('1:15,50')
  })
  it('points', () => {
    expect(afficherValeur(184320000, 'points')).toBe('184 320 000')
  })
})
