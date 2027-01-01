import { describe, expect, it } from 'vitest'
import { anneeDuBilan, bilanAnnee } from './regles.js'

const match = (joue_le, ...camps) => ({ id: joue_le, discipline_id: 'baby', joue_le, camps: camps.map(([ids, rang], numero) => ({ numero, rang, score: null, camp_joueurs: ids.map((joueur_id) => ({ joueur_id })) })) })
const vide = { resultats: [], historique: [], annuels: [], champions: [], groupeId: 'g', annee: 2026 }

describe('bilan de l’année', () => {
  it('compte les prix, ex æquo compris', () => {
    const b = bilanAnnee({
      ...vide,
      resultats: [
        match('2026-03-05T20:00', [['a'], 1], [['b'], 2]), match('2026-03-05T21:00', [['a'], 1], [['b'], 2]), match('2026-03-06T20:00', [['a'], 1], [['b'], 1]),
        match('2026-03-07T20:00', [['b'], 1], [['a'], 2]), match('2026-03-08T20:00', [['c'], 1], [['a'], 2], [['b'], 3]),
      ],
      historique: [{ joueur_id: 'a', realise_le: '2026-05-01' }, { joueur_id: 'b', realise_le: '2026-05-01' }, { joueur_id: 'c', realise_le: '2025-05-01' }],
      annuels: [{ annee: 2026, groupes: ['g'], atteint_le: 'x' }, { annee: 2026, groupes: ['g'] }, { annee: 2026, groupes: [] }, { annee: 2027, groupes: ['g'] }],
      champions: [{ saison: '2026-01-01', joueur_id: 'a' }, { saison: '2025-10-01', joueur_id: 'b' }],
    })
    expect([b.matchs, b.jeu.nb, b.records]).toEqual([5, 5, 2])
    expect(b.assidu).toEqual({ ids: ['a', 'b'], nb: 5 })
    expect(b.vainqueur).toEqual({ ids: ['a'], nb: 2 })
    expect(b.serie).toEqual({ ids: ['a'], nb: 2 })
    expect(b.regulier).toEqual({ ids: ['a'], nb: 40 })
    expect(b.jour.nb).toBe(2)
    expect(b.duel).toEqual({ a: 'a', b: 'b', gagnesA: 2, gagnesB: 1, nb: 4 })
    expect(b.roi.ids).toEqual(['a', 'b'])
    expect(b.objectifs).toEqual({ nb: 2, tenus: 1 })
    expect(b.champions).toHaveLength(1)
    expect(b.parJeu).toEqual([{ discipline_id: 'baby', nb: 5, premier: { ids: ['a'], nb: 2 } }])
  })
  it('donne une victoire à chaque co-vainqueur', () => {
    expect(bilanAnnee({ ...vide, resultats: [match('2026-03-05', [['a'], 1], [['b'], 1], [['c'], 3])] }).vainqueur).toEqual({ ids: ['a', 'b'], nb: 1 })
  })
  it('dit qui tenait chaque record à la fin de l’année', () => {
    const h = (discipline_id, joueur_id, realise_le) => ({ discipline_id, joueur_id, realise_le })
    const historique = [h('10km', 'c', '2027-02-01'), h('10km', 'b', '2026-06-01'), h('pompes', 'a', '2025-03-01'), h('10km', 'a', '2025-01-01')]
    expect(bilanAnnee({ ...vide, historique }).tenus.map((x) => [x.discipline_id, x.joueur_id])).toEqual([['10km', 'b'], ['pompes', 'a']])
  })
  it('ne décerne rien quand il ne s’est rien passé', () => {
    const b = bilanAnnee(vide)
    expect([b.matchs, b.jeu, b.vainqueur, b.duel, b.serie, b.roi]).toEqual([0, null, null, null, null, null])
  })
  it('se montre autour du nouvel an', () => {
    expect(anneeDuBilan(new Date(2026, 11, 14))).toBeNull()
    expect(anneeDuBilan(new Date(2026, 11, 15))).toBe(2026)
    expect(anneeDuBilan(new Date(2027, 0, 31))).toBe(2026)
    expect(anneeDuBilan(new Date(2027, 1, 1))).toBeNull()
  })
})
