import { describe, expect, it } from 'vitest'
import { lignesElo, lignesSaison } from './lignes.js'

describe('lignes de classement', () => {
  it('Elo d’une discipline, du plus haut au plus bas, arrondi', () => {
    const elo = [
      { discipline_id: 'd1', joueur_id: 'a', nom: 'A', actif: true, valeur: '986.40', dernier_delta: '-16.2' },
      { discipline_id: 'd1', joueur_id: 'b', nom: 'B', actif: true, valeur: '1048.6', dernier_delta: null },
      { discipline_id: 'd2', joueur_id: 'c', nom: 'C', actif: true, valeur: '1100', dernier_delta: 3 },
    ]
    expect(lignesElo(elo, 'd1').map((l) => [l.nom, l.valeur, l.petit])).toEqual([['B', 1049, 0], ['A', 986, -16.2]])
  })
  it('saison : classés ou non, total signé', () => {
    const s = [
      { joueur_id: 'a', nom: 'A', actif: true, total: '-3.4', classe: true },
      { joueur_id: 'b', nom: 'B', actif: true, total: '12', classe: true },
      { joueur_id: 'c', nom: 'C', actif: true, total: '40', classe: false },
    ]
    expect(lignesSaison(s, true).map((l) => [l.nom, l.valeur])).toEqual([['B', '+12'], ['A', '−3']])
    expect(lignesSaison(s, false)).toHaveLength(1)
  })
})
