import { describe, expect, it } from 'vitest'
import { nomSuivant } from './editions.js'

describe('nomSuivant', () => {
  it('ajoute ou avance l’année', () => {
    expect([nomSuivant('Les mardis', 2026), nomSuivant('Vacances 2026', 2026), nomSuivant('Ski 2024', 2027)]).toEqual(['Les mardis 2026', 'Vacances 2027', 'Ski 2027'])
    expect(nomSuivant('x'.repeat(40), 2026)).toHaveLength(40)
  })
})
