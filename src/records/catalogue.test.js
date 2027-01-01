import { describe, expect, it } from 'vitest'
import { IDEES, catalogue, categories, chercher, contenuCategorie, distanceDe, erreurNouveau } from './catalogue.js'

const disciplines = [
  { id: '1', nom: '5 KM', mode: 'performance', categorie: null, archivee: false },
  { id: '2', nom: 'Marathon', mode: 'performance', categorie: 'Course à pied', archivee: true },
  { id: '3', nom: 'Tetris', mode: 'match', archivee: false },
]

describe('catalogue', () => {
  const tout = catalogue({ disciplines: disciplines })
  it('retire les idées déjà prises, même archivées ou en match', () => {
    expect(tout).toHaveLength(IDEES.length - 3 + 1)
    expect(tout.at(-1)).toMatchObject({ id: '1', categorie: 'Les nôtres' })
  })
  it('cherche sans accents, dans le nom et la catégorie', () => {
    expect(chercher(tout, 'course').map((r) => r.nom)).toEqual(['10 km', 'Semi-marathon', 'Trail le plus dur'])
    expect(chercher(tout, 'betises')).toHaveLength(2)
  })
  it('liste les catégories une fois', () => expect(categories(tout)).toEqual(['Course à pied', 'Muscles', 'Jeux', 'Bêtises', 'Les nôtres']))
  it('range par famille, puis par distance', () => {
    const perf = (nom, categorie) => ({ id: nom, nom, categorie, mode: 'performance' })
    const noms = catalogue({ disciplines: [perf('Zumba', 'Danse'), perf('Semi', 'Course à pied'), perf('10km route', 'Course à pied'), perf('400 m', 'Course à pied'), perf('Sieste', null), perf('1,5 km', 'Course à pied')], idees_cachees: IDEES.map((i) => i.nom) }).map((r) => r.nom)
    expect(noms).toEqual(['400 m', '1,5 km', '10km route', 'Semi', 'Zumba', 'Sieste'])
    expect(['5K', 'Marathon', 'Pompes en 2 min', 'Semi-marathon'].map(distanceDe)).toEqual([5, 42.195, null, 21.1])
  })
  it('renomme une catégorie avec ses records rangés et ses idées', () => {
    const base = [{ id: 'a', nom: 'Sieste', mode: 'performance', categorie: 'Bêtises', archivee: true }, { id: 'b', nom: 'Uno', mode: 'match' }]
    const { ids, idees } = contenuCategorie({ disciplines: base }, 'Bêtises')
    expect(ids).toEqual(['a'])
    expect(idees.map((i) => i.nom)).toEqual(['Lancer de tong', 'Tranches de raclette'])
  })
  it('contrôle un record maison', () => {
    const base = { nom: 'Apnée', categorie: 'Eau', suffixe: '' }
    expect(erreurNouveau(base, disciplines)).toBeNull()
    expect(erreurNouveau({ ...base, nom: 'tétris' }, disciplines)).toMatch('déjà pris')
    expect(erreurNouveau({ ...base, categorie: ' ' }, disciplines)).toMatch('catégorie')
  })
})
