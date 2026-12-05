import { describe, expect, it } from 'vitest'
import { lignesBilan, soireeAffichee } from './bilan.js'

describe('bilan de soirée', () => {
  it('trie par victoires puis variations', () => {
    const b = [{ nom: 'A', victoires: 2, total: '5' }, { nom: 'B', victoires: 3, total: '-2' }, { nom: 'C', victoires: 2, total: '9' }]
    expect(lignesBilan(b).map((l) => l.nom)).toEqual(['B', 'C', 'A'])
  })
  it('affiche la soirée ouverte ou un bilan récent', () => {
    const m = new Date('2026-12-06T10:00:00Z')
    expect(soireeAffichee(null, m)).toBeNull()
    expect(soireeAffichee({ fin: null }, m)).toBe('ouverte')
    expect(soireeAffichee({ fin: '2026-12-06T01:00:00Z' }, m)).toBe('bilan')
    expect(soireeAffichee({ fin: '2026-12-05T20:00:00Z' }, m)).toBeNull()
  })
})
