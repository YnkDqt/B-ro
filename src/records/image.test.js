import { describe, expect, it } from 'vitest'
import { dimensionsReduites } from './image.js'

describe('dimensionsReduites', () => {
  it('réduit le plus grand côté à 1600 px', () => {
    expect(dimensionsReduites(4032, 3024)).toEqual({ largeur: 1600, hauteur: 1200 })
    expect(dimensionsReduites(3024, 4032)).toEqual({ largeur: 1200, hauteur: 1600 })
  })
  it('n’agrandit jamais', () => {
    expect(dimensionsReduites(800, 600)).toEqual({ largeur: 800, hauteur: 600 })
  })
})
