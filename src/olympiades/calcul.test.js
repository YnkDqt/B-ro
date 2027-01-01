import { describe, expect, it } from 'vitest'
import { aVenir, campsEpreuve, coupe, erreurOlympiade, etatOlympiade, periode, pointsPour, premiers } from './calcul.js'

const rangs = (...camps) => camps.map(([joueurs, rang]) => ({ joueurs, rang }))
const epreuve = (classement, plus) => ({ classement, resultat: null, compte_double: false, ...plus })
const duels = (e) => Object.fromEntries(e.map((l) => [l.joueur ?? l.nom, [l.points, l.rang]]))
const equipes = [{ nom: 'Rouges', joueurs: ['a', 'b'] }, { nom: 'Bleus', joueurs: ['c'] }]

describe('olympiade', () => {
  it('donne des points selon la place, doublés au besoin', () => {
    expect([1, 2, 3, 4, 5, 6, 12].map((r) => pointsPour(r))).toEqual([10, 6, 4, 3, 2, 1, 1])
    expect(pointsPour(1, true)).toBe(20)
  })
  it('additionne seul et en équipe, sans oublier les absents ni les invités', () => {
    const o = { participants: ['a', 'b', 'c'], equipes, epreuves: [
      epreuve(rangs([['a', 'b'], 2], [['c'], 1])),
      epreuve(rangs([['a'], 1], [['c'], 1], [['z'], 3]), { compte_double: true }),
      epreuve(null),
    ] }
    const e = etatOlympiade(o)
    expect([e.total, e.notees]).toEqual([3, 2])
    expect(duels(e.individuel)).toEqual({ c: [30, 1], a: [26, 2], z: [8, 3], b: [6, 4] })
    // Rouges : 6 à deux, puis 20 pour le seul présent.
    expect(duels(e.equipes)).toEqual({ Bleus: [30, 1], Rouges: [26, 2] })
  })
  it('fait peser pareil une petite et une grande équipe', () => {
    const e = etatOlympiade({ participants: [], equipes, epreuves: [epreuve(rangs([['a'], 1], [['c'], 2], [['b'], 3]))] })
    expect(duels(e.equipes)).toEqual({ Rouges: [7, 1], Bleus: [6, 2] })
  })
  it('donne sa moyenne à qui anime, doublée si l’épreuve compte double', () => {
    const jouee = epreuve(rangs([['a'], 1], [['b'], 2], [['c'], 3]), { id: 'x', compte_double: true })
    const animee = epreuve(rangs([['b'], 1], [['c'], 2]), { id: 'y', animateur: 'a' })
    const e = etatOlympiade({ participants: ['a', 'b', 'c'], equipes, epreuves: [jouee, animee] })
    expect(e.anime).toEqual({ y: 10 })
    expect(duels(e.individuel)).toEqual({ a: [30, 1], b: [22, 2], c: [14, 3] })
    expect(duels(e.equipes)).toEqual({ Rouges: [26, 1], Bleus: [14, 2] })
    // Rien joué d'autre : la moyenne des joueurs. Et qui joue quand même garde ses points.
    expect(etatOlympiade({ participants: ['a'], equipes: [], epreuves: [animee] }).anime).toEqual({ y: 8 })
    expect(etatOlympiade({ participants: ['a'], equipes: [], epreuves: [{ ...jouee, animateur: 'a' }] }).anime).toEqual({})
  })
  it('départage au nombre de victoires, sinon ex æquo', () => {
    const e = etatOlympiade({ participants: ['a', 'b', 'c'], equipes: [], epreuves: [epreuve(rangs([['a'], 1], [['b'], 2])), epreuve(rangs([['x'], 1], [['y'], 2], [['b'], 3]))] })
    expect(duels(e.individuel)).toMatchObject({ a: [10, 1], x: [10, 1], b: [10, 3] })
    expect(premiers(e.individuel).map((l) => l.joueur)).toEqual(['a', 'x'])
    expect(premiers(etatOlympiade({ participants: ['a'], equipes: [], epreuves: [] }).individuel)).toEqual([])
  })
  it('lit le match d’une épreuve, sauf effacé ou à revoir', () => {
    const resultat = (statut) => ({ statut, camps: [{ numero: 1, rang: 1, score: 3, camp_joueurs: [{ joueur_id: 'a' }] }] })
    expect(campsEpreuve(epreuve(null, { resultat: resultat('en_attente') }))).toEqual([{ joueurs: ['a'], rang: 1, score: 3 }])
    expect(['annule', 'conteste'].map((s) => campsEpreuve(epreuve(null, { resultat: resultat(s) })))).toEqual([null, null])
  })
  it('réunit les olympiades d’une année dans la Coupe', () => {
    const o = (debut, ...camps) => ({ debut, participants: ['a', 'b', 'd'], equipes: [], epreuves: [epreuve(rangs(...camps))] })
    const c = coupe([o('2027-02-05', [['a'], 1], [['b'], 2]), o('2027-08-01', [['b'], 1], [['a'], 3]), o('2026-08-01', [['d'], 1], [['a'], 2])], 2027)
    expect(c).toEqual([{ joueur: 'b', points: 16, victoires: 1, nb: 2, rang: 1 }, { joueur: 'a', points: 14, victoires: 1, nb: 2, rang: 2 }])
    expect(coupe([], 2027)).toEqual([])
  })
  it('sait lesquelles arrivent, et quand', () => {
    const l = [{ nom: 'loin', debut: '2027-08-01' }, { nom: 'finie', debut: '2027-01-01', close_le: 'x' }, { nom: 'bientôt', debut: '2027-02-05' }]
    expect(aVenir(l, { aujourdhui: '2027-01-30' }).map((o) => o.nom)).toEqual(['bientôt', 'loin'])
    expect(aVenir(l, { aujourdhui: '2027-01-30', bientot: true }).map((o) => o.nom)).toEqual(['bientôt'])
    expect(aVenir(l, { aujourdhui: '2027-01-20', bientot: true })).toEqual([])
    expect(['2027-02-05', '2027-02-07', '2027-03-01'].map((fin) => periode({ debut: '2027-02-05', fin }))).toEqual(['Le 5 février', 'Du 5 au 7 février', 'Du 5 février au 1er mars'])
  })
  it('vérifie avant d’envoyer', () => {
    const o = { nom: 'Narbonne', debut: '2027-02-05', fin: '2027-02-07', participants: ['a', 'b'], equipes: [] }
    expect(erreurOlympiade(o)).toBeNull()
    expect(erreurOlympiade({ ...o, fin: '2027-02-01' })).toMatch('après')
    expect(erreurOlympiade({ ...o, participants: ['a'] })).toMatch('2 participants')
    expect(erreurOlympiade({ ...o, equipes: [{ nom: 'A', joueurs: ['a'] }, { nom: 'B', joueurs: [] }] })).toMatch('Chaque équipe')
  })
})
