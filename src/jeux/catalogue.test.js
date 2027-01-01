import { describe, expect, it } from 'vitest'
import { rejouer } from '../parties/moteurs/index.js'
import { chercherJeux, compteursDe, JEUX, modeleDe, parTheme, THEMES, tousLesJeux } from './catalogue.js'
import { optionsDe } from './compteurs.js'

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
