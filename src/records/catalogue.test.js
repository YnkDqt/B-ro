import { describe, expect, it } from 'vitest'
import { IDEES, catalogue, categories, chercher, erreurNouveau } from './catalogue.js'

const disciplines = [
  { id: '1', nom: '5 KM', mode: 'performance', categorie: null, archivee: false },
  { id: '2', nom: 'Marathon', mode: 'performance', categorie: 'Course à pied', archivee: true },
  { id: '3', nom: 'Tetris', mode: 'match', archivee: false },
]

describe('catalogue', () => {
  const tout = catalogue(disciplines)
  it('retire les idées déjà prises, même archivées ou en match', () => {
    expect(tout).toHaveLength(IDEES.length - 3 + 1)
    expect(tout[0]).toMatchObject({ id: '1', categorie: 'Les nôtres' })
  })
  it('cherche sans accents, dans le nom et la catégorie', () => {
    expect(chercher(tout, 'course').map((r) => r.nom)).toEqual(['10 km', 'Semi-marathon'])
    expect(chercher(tout, 'betises')).toHaveLength(2)
  })
  it('liste les catégories une fois', () => expect(categories(tout)).toEqual(['Les nôtres', 'Course à pied', 'Muscles', 'Jeux', 'Bêtises']))
  it('contrôle un record maison', () => {
    const base = { nom: 'Apnée', categorie: 'Eau', suffixe: '' }
    expect(erreurNouveau(base, disciplines)).toBeNull()
    expect(erreurNouveau({ ...base, nom: 'tétris' }, disciplines)).toMatch('déjà pris')
    expect(erreurNouveau({ ...base, categorie: ' ' }, disciplines)).toMatch('catégorie')
  })
})
