import { describe, expect, it } from 'vitest'
import { BADGES, murBadges, valeurs } from './badges.js'
import { gagnesDansGroupe } from './gagnes.js'

const joueurs = [{ id: 'm', user_id: 'u', nom: 'Ynk' }, { id: 'l', user_id: 'v', nom: 'Léo' }, { id: 'k', invite: true, nom: 'Karim' }, { id: 'r', invite: true, nom: 'Roro' }]
const disciplines = [{ id: 'd', nom: 'Babyfoot' }, { id: 'e', nom: 'Uno' }]
const match = (jour, jeu, ...camps) => ({ id: jour + jeu, discipline_id: jeu, joue_le: jour, camps: camps.map(([id, rang], i) => ({ numero: i + 1, rang, score: null, camp_joueurs: [{ joueur_id: id }] })) })
const groupe = { titres: 0, saisons: 0, olympiades: 0 }
const de = (resultats, plus = {}) => valeurs({ joueurs, disciplines, resultats, estSoi: (j) => j.user_id === 'u', persos: [], histo: null, groupe, ...plus })

describe('badges', () => {
  it('a une valeur pour chacun, même sans rien avoir fait', () => {
    const v = de([])
    for (const b of BADGES) expect([b.id, v[b.id]]).toEqual([b.id, 0])
    expect(murBadges(v).every((b) => b.niveau === 0 && b.suite)).toBe(true)
  })
  it('compte matchs, séries, revanches et nuits', () => {
    const v = de([
      match('2026-12-01T20:00:00', 'd', ['m', 2], ['l', 1]),
      match('2026-12-01T21:00:00', 'd', ['m', 1], ['l', 2]),
      match('2026-12-02T01:00:00', 'd', ['m', 1], ['l', 2]),
      match('2026-12-03T20:00:00', 'e', ['m', 1], ['l', 2]),
      match('2026-12-04T20:00:00', 'e', ['m', 1], ['l', 1]),
      match('2026-12-05T20:00:00', 'e', ['m', 4], ['l', 1], ['k', 2], ['r', 3]),
      match('2026-12-06T20:00:00', 'e', ['l', 1], ['k', 2]),
    ])
    expect(v).toMatchObject({ partant: 6, gagnant: 3, feu: 3, revanche: 1, bourreau: 3, curieux: 2, journee: 2, nuit: 1, perdant: 1, lanterne: 1 })
  })
  it('compte les marques, les 180 et ce qui est gagné dans le groupe', () => {
    const perso = { progression: [1, 2, 3], essais: [{ preuve_chemin: 'x' }, {}, {}, {}] }
    expect(de([], { persos: [perso], histo: { max: 2 }, groupe: { titres: 1, saisons: 2, olympiades: 3 } })).toMatchObject({ records: 1, progres: 2, photo: 1, max: 2, titres: 1, saisons: 2, olympien: 3 })
  })
  it('range le mur et annonce la suite', () => {
    const mur = murBadges({ ...de([]), partant: 12, feu: 10 })
    expect(mur.slice(0, 2)).toMatchObject([{ id: 'feu', niveau: 3, suite: null, texte: '10 victoires d’affilée' }, { id: 'partant', niveau: 2, suite: '50 matchs joués' }])
  })
  it('lit les trophées du groupe', () => {
    const donnees = {
      titres: [{ joueurs: ['m', 'l'] }], champions: [{ joueur_id: 'm' }, { joueur_id: 'l' }], resultats: [], saisons: [], pronos: [],
      annees: [{ discipline_id: 'd', nom: '2025', places: [{ joueur: 'm', rang: 1 }, { joueur: 'l', rang: null }] }],
      olympiades: [{ close_le: 'x', participants: ['m', 'l'], equipes: [], epreuves: [{ id: 'e', classement: [{ joueurs: ['m'], rang: 1 }, { joueurs: ['l'], rang: 2 }] }] }],
    }
    const g = { disciplines: [{ id: 'd', nom: 'Babyfoot', mode: 'match' }] }
    expect(gagnesDansGroupe({ groupe: g, donnees, joueurId: 'm' })).toEqual({ titres: 1, saisons: 2, olympiades: 1 })
    expect(gagnesDansGroupe({ groupe: g, donnees, joueurId: 'l' })).toEqual({ titres: 1, saisons: 1, olympiades: 0 })
  })
})
