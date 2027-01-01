import { describe, expect, it } from 'vitest'
import { casesRemplies, champions, classementChampionnat, etatSaison, lireEquipes, lirePalmares, mettreBonus, monter, poser, PRONO_VIDE, rangs, saisonPassee, saisonSuivante, verdict } from './calcul.js'
import { CHAMPIONNATS } from './championnats.js'

describe('remplir', () => {
  it('pose, retire, puis rebouche le trou', () => {
    const a = poser(poser(['', '', ''], 'Lens'), 'Nice')
    expect(a).toEqual(['Lens', 'Nice', ''])
    expect(poser(poser(a, 'Lens'), 'Lyon')).toEqual(['Lyon', 'Nice', ''])
    expect(poser(['Lens'], 'Nice')).toEqual(['Lens'])
  })
  it('monte d’une place', () => expect(monter(['a', 'b', 'c'], 2)).toEqual(['a', 'c', 'b']))
  it('un bonus ne sert qu’une fois', () => expect(mettreBonus([{ bonus: 4 }, { bonus: 2 }, { bonus: 1 }], 2, 4).map((v) => v.bonus)).toEqual([1, 2, 4]))
  it('compte les cases', () => expect(casesRemplies({ ...PRONO_VIDE, haut: ['a', '', '', '', '', '', '', ''], visions: [{ texte: ' ' }, { texte: 'oui' }] })).toBe(2))
  it('lit les équipes', () => expect(lireEquipes(' Lens \n\nNice\nLens')).toEqual(['Lens', 'Nice']))
  it('des championnats sans doublon ni nom trop long', () => {
    for (const c of CHAMPIONNATS) expect([c.nom, new Set(c.equipes).size, c.equipes.every((e) => e.length <= 30)]).toEqual([c.nom, ['Ligue 1', 'Bundesliga'].includes(c.nom) ? 18 : 20, true])
  })
})

describe('classer', () => {
  const saison = (nom, ...l) => ({ nom, fini_le: 'x', palmares: l.map(([joueur, titres, points]) => ({ joueur, titres, points })) })
  it('les championnats gagnés passent avant les points', () => {
    expect(rangs([{ joueur: 'r', titres: 2, points: 93.62 }, { joueur: 'y', titres: 3, points: 83.8 }, { joueur: 'd', titres: 2, points: 93.62 }]).map((l) => l.joueur + l.rang)).toEqual(['y1', 'r2', 'd2'])
  })
  it('lit une année passée, zéro compris', () => {
    const lire = (titres, points) => lirePalmares([{ joueur: 'd', titres, points }])
    expect(lire('0', '70')).toEqual([{ joueur: 'd', titres: 0, points: 70 }])
    expect(lire('', '83,8')).toEqual([{ joueur: 'd', titres: 0, points: 83.8 }])
    expect([lire('1,5', '3'), lire('x', '3'), lire('1', '-2')]).toEqual([null, null, null])
  })
  it('compte les années gagnées, ignore une saison en cours', () => {
    expect(champions([saison('22/23', ['y', 3, 80], ['r', 2, 82]), saison('25/26', ['r', 3, 112]), saison('23/24', ['y', 3, 83]), { nom: '27/28', fini_le: null }]))
      .toEqual([{ joueur: 'y', annees: ['23/24', '22/23'] }, { joueur: 'r', annees: ['25/26'] }])
  })
  it('un championnat, avec qui n’a rien rempli', () => {
    expect(classementChampionnat({ pronos: [{ joueur: 'a', points: { total: 3 } }, { joueur: 'b', points: { total: 9 } }] }, ['a', 'b', 'c']).map((l) => l.joueur + l.points + l.rang)).toEqual(['b91', 'a32', 'c03'])
  })
  it('même buteur, même verdict ; une vision reste à soi', () => {
    const pronos = [{ joueur: 'a', cracks: ['Mbappé'] }, { joueur: 'b', cracks: ['mbappe '] }, { joueur: 'c', cracks: [''] }]
    expect(verdict(pronos, 'a', 'c0', true)).toEqual({ a: { c0: true }, b: { c0: true } })
    expect(verdict(pronos, 'a', 'v0', false)).toEqual({ a: { v0: false } })
  })
})

describe('les dates', () => {
  it('propose la prochaine saison', () => {
    expect(saisonSuivante(new Date(2027, 0, 1))).toEqual({ limite: new Date(2027, 8, 2, 20), nom: '27/28' })
    expect(saisonSuivante(new Date(2027, 9, 1)).nom).toBe('28/29')
  })
  it('remonte les années passées', () => {
    expect(saisonPassee([], new Date(2027, 0, 1))).toBe('25/26')
    expect(saisonPassee([{ nom: '25/26' }, { nom: '24/25' }, { nom: '27/28', limite: 'x' }])).toBe('23/24')
    expect(saisonPassee([{ nom: '00/01' }])).toBe('99/00')
  })
  it('suit l’état', () => {
    const t = new Date(2027, 5, 1)
    expect([{ limite: '2027-09-02T18:00:00Z' }, { limite: '2026-09-02T18:00:00Z' }, { limite: null, fini_le: 'x' }].map((s) => etatSaison(s, t))).toEqual(['ouverte', 'suivie', 'finie'])
  })
})
