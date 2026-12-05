import { describe, expect, it } from 'vitest'
import { ENTREES, PAGE_DEPART, pageValide, pastilles } from './navigation.js'

describe('navigation', () => {
  it('5 entrées, « Ajouter » au centre', () => {
    expect(ENTREES).toHaveLength(5)
    expect(ENTREES[2].id).toBe('ajouter')
  })
  it('replie une page inconnue sur le Fil', () => {
    expect(pageValide('profil')).toBe('profil')
    expect(pageValide('nimporte')).toBe(PAGE_DEPART)
  })
  it('compte les pastilles', () => {
    expect(pastilles(null)).toEqual({ fil: 0, paris: 0, total: 0 })
    expect(pastilles({ resultats: 2, performances: 1, defis: 1, paris: 0 })).toEqual({ fil: 3, paris: 1, total: 4 })
  })
})
