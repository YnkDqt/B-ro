import { describe, expect, it } from 'vitest'
import { courbesSaison, lignesElo, lignesRecords, lignesSaison, phrasePlace } from './lignes.js'

const elo = [
  { discipline_id: 'd1', joueur_id: 'a', valeur: '986.40' }, { discipline_id: 'd1', joueur_id: 'b', valeur: '1048.6' },
  { discipline_id: 'd1', joueur_id: 'c', valeur: '1049.2' }, { discipline_id: 'd2', joueur_id: 'x', valeur: '1100' },
]

describe('lignes de classement', () => {
  it('niveau par jeu : arrondi, ex æquo, barres', () => {
    const l = lignesElo(elo, 'd1')
    expect(l.map((x) => [x.joueur_id, x.rang, x.texte])).toEqual([['b', 1, '1049'], ['c', 1, '1049'], ['a', 3, '986']])
    expect(l.map((x) => x.largeur)).toEqual([74, 74, 46])
  })
  it('saison : classés seulement, total signé, bonus à part', () => {
    const s = [
      { joueur_id: 'a', total: '-3.4', bonus: '0', classe: true }, { joueur_id: 'b', total: '42', bonus: '30', classe: true },
      { joueur_id: 'c', total: '60', bonus: '0', classe: false },
    ]
    expect(lignesSaison(s).map((x) => [x.joueur_id, x.texte, x.bonus])).toEqual([['b', '+42', 30], ['a', '−3', 0]])
  })
  it('courbe de la saison : cumul par jour, arrivée au total', () => {
    const saison = [{ joueur_id: 'a', total: '40', classe: true }, { joueur_id: 'b', total: '-10', classe: true }, { joueur_id: 'c', total: '5', classe: false }]
    const deltas = [{ joueur_id: 'a', delta: '4', joue_le: '2026-11-02T20:00' }, { joueur_id: 'a', delta: '16', joue_le: '2026-11-02T10:00' }, { joueur_id: 'b', delta: '-10', joue_le: '2026-11-02T10:00' }]
    const r = courbesSaison({ saison, deltas, atteints: [{ joueur_id: 'a', points: 20, realise_le: '2026-11-05T10:00' }], moiId: 'b', debut: '2026-10-01', maintenant: new Date(2026, 11, 1) })
    expect(r.map((c) => [c.joueur_id, c.points.map((p) => p.y)])).toEqual([['a', [0, 20, 40, 40]], ['b', [0, -10, -10]]])
  })
  it('dit ce qu’il manque', () => {
    const l = lignesElo(elo, 'd1')
    expect(phrasePlace(l, 'a', () => 'Karim')).toBe('Il te manque 64 points pour passer devant Karim.')
    expect(phrasePlace(l, 'b', () => '')).toMatch('Tu es devant')
    expect(phrasePlace(l, 'z', () => '')).toMatch('pas encore')
  })
  it('records détenus', () => expect(lignesRecords([{ joueur_id: 'a', nb: 2 }])[0]).toMatchObject({ rang: 1, texte: '2', largeur: 74 }))
})
