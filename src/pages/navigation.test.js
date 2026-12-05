import { describe, expect, it } from 'vitest'
import { ENTREES, PAGE_DEPART, pageValide } from './navigation.js'

describe('navigation', () => {
  it('5 entrées, « Ajouter » au centre', () => {
    expect(ENTREES).toHaveLength(5)
    expect(ENTREES[2].id).toBe('ajouter')
  })
  it('replie une page inconnue sur le Fil', () => {
    expect(pageValide('profil')).toBe('profil')
    expect(pageValide('nimporte')).toBe(PAGE_DEPART)
  })
})
