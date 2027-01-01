import { describe, expect, it } from 'vitest'
import { rejouer } from '../parties/moteurs/index.js'
import { chercherJeux, compteursDe, JEUX, modeleDe, parTheme, quiConviennent, THEMES, tousLesJeux } from './catalogue.js'
import { optionsDe } from './compteurs.js'
import { enBref, FICHES } from './fiches.js'

const d = (id, nom, plus) => ({ id, nom, mode: 'match', ...plus })

describe('catalogue des jeux', () => {
  it('reconnaît un jeu par son nom, ou par son modèle s’il est renommé', () => {
    expect(modeleDe({ nom: 'baby-foot' }).cle).toBe('babyfoot')
    expect(modeleDe({ nom: 'Le mardi', modele: 'babyfoot' }).cle).toBe('babyfoot')
    expect(modeleDe({ nom: 'Jeu maison' })).toBeNull()
  })
  it('met les jeux du groupe d’abord, sans doublon ni jeu rangé', () => {
    const l = tousLesJeux([d('a', 'Baby'), d('b', 'Uno'), d('c', 'Tarot', { archivee: true })], [{ discipline_id: 'b', joue_le: '2' }])
    expect(l.slice(0, 2).map((j) => j.id)).toEqual(['b', 'a'])
    expect(l.filter((j) => ['babyfoot', 'uno', 'tarot'].includes(j.modele))).toEqual([])
  })
  it('range par thème, les jeux écrits par le groupe dans « Autres »', () => {
    const rayons = parTheme([{ id: 'x', nom: 'Jeu maison' }, ...JEUX])
    expect(rayons.map((t) => t.nom)).toEqual(THEMES.map((t) => t.nom))
    expect(rayons.at(-1).jeux.map((j) => j.nom)).toEqual(['Jeu maison'])
    expect(rayons.flatMap((t) => t.jeux)).toHaveLength(JEUX.length + 1)
  })
  it('cherche aussi dans les autres noms', () => expect(chercherJeux(tousLesJeux([], []), 'fifa').map((j) => j.nom)).toEqual(['Foot sur console']))
  it('a pour chaque jeu un but, trois étapes, et un nom unique', () => {
    for (const j of JEUX) {
      expect(j.but, j.nom).toBeTruthy()
      expect(j.etapes, j.nom).toHaveLength(3)
      expect(j.min <= j.max, j.nom).toBe(true)
      expect(j.nom.length, j.nom).toBeLessThanOrEqual(30)
    }
    const noms = JEUX.flatMap((j) => [...new Set(j.noms)])
    expect(noms.filter((n, i) => noms.indexOf(n) !== i)).toEqual([])
    expect(Object.keys(FICHES).sort()).toEqual(JEUX.map((j) => j.cle).sort())
  })
  it('affine par nombre et par durée', () => {
    const noms = (filtre) => quiConviennent([{ nom: 'Jeu maison' }, { nom: 'Loup-garou' }, { nom: 'Échecs' }, { nom: 'Uno' }, { nom: 'Risk' }], filtre).map((j) => j.nom)
    expect(noms({})).toHaveLength(5)
    expect(noms({ nombre: 2 })).toEqual(['Échecs', 'Uno', 'Risk'])
    expect(noms({ nombre: 10 })).toEqual(['Loup-garou', 'Uno'])
    expect(noms({ duree: 'court' })).toEqual(['Échecs', 'Uno'])
    expect(noms({ nombre: 2, duree: 'long' })).toEqual(['Risk'])
    expect(['court', 'moyen', 'long'].map((duree) => quiConviennent([{ nom: 'Mon Petit Prono' }], { duree }).length)).toEqual([0, 0, 0])
    expect([enBref(FICHES.risk), enBref(FICHES.echecs)]).toEqual(['2 à 6 joueurs, 3 h', '2 joueurs'])
    expect([enBref(FICHES.belote, true), enBref(FICHES.uno, true)]).toEqual(['à 4, 45 min', '2 à 10, 20 min'])
  })
  it('a des compteurs qui démarrent tous, et des sources pour chaque règle', () => {
    for (const j of [...JEUX, null]) {
      for (const c of compteursDe(j)) {
        const e = rejouer({ moteur: c.moteur, options: optionsDe(c), camps: [['a'], ['b']], coups: [] })
        expect(e.fini, `${j?.nom} ${c.nom}`).toBe(false)
      }
      const ids = compteursDe(j).map((c) => c.id)
      expect(new Set(ids).size, j?.nom).toBe(ids.length)
      if (j?.regles) expect(j.sources.length).toBeGreaterThan(0)
    }
  })
})
