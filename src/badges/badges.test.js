import { describe, expect, it } from 'vitest'
import { BADGES, murBadges } from './badges.js'
import { gagnesDansGroupe } from './gagnes.js'
import { preuves } from './preuves.js'

const joueurs = [{ id: 'm', user_id: 'u', nom: 'Ynk' }, { id: 'l', user_id: 'v', nom: 'Léo' }, { id: 'k', invite: true, nom: 'Karim' }, { id: 'r', invite: true, nom: 'Roro' }]
const disciplines = [{ id: 'd', nom: 'Babyfoot' }, { id: 'e', nom: 'Uno' }]
const match = (jour, jeu, ...camps) => ({ id: jour + jeu, discipline_id: jeu, joue_le: jour, camps: camps.map(([id, rang], i) => ({ numero: i + 1, rang, score: null, camp_joueurs: [{ joueur_id: id }] })) })
const groupe = { titres: [], saisons: [], olympiades: [] }
const tout = (resultats, plus = {}) => preuves({ joueurs, disciplines, resultats, estSoi: (j) => j.user_id === 'u', persos: [], histo: null, groupe, ...plus })
const nombres = (p) => Object.fromEntries(Object.entries(p).map(([id, { nb }]) => [id, nb]))
const de = (...args) => nombres(tout(...args))
const SOIREE = [match('2026-12-01T20:00:00', 'd', ['m', 2], ['l', 1]), match('2026-12-01T21:00:00', 'd', ['m', 1], ['l', 2]), match('2026-12-02T20:00:00', 'd', ['m', 1], ['l', 2]), match('2026-12-03T20:00:00', 'e', ['m', 1], ['l', 2]), match('2026-12-04T20:00:00', 'e', ['m', 1], ['k', 2])]

describe('badges', () => {
  it('a une valeur pour chacun, même sans rien avoir fait', () => {
    const v = de([])
    for (const b of BADGES) expect([b.id, v[b.id]]).toEqual([b.id, 0])
    expect(murBadges(tout([])).every((b) => b.niveau === 0 && b.suite)).toBe(true)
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
    const essai = (id, valeur, plus) => ({ id, valeur, realise_le: `2026-12-0${id}T10:00:00`, discipline_id: 'x', groupe_id: 'g', ...plus })
    const [a, b, c] = [essai(1, 30), essai(2, 35, { preuve_chemin: 'x' }), essai(3, 40)]
    const perso = { record: { nom: 'Pompes', unite: 'nombre' }, progression: [a, b, c], essais: [a, b, c] }
    expect(de([], { persos: [perso], histo: { matchs: [{ id: 'q', le: '2026-12-01', max: 2 }, { id: 'z', le: '2026-12-02', max: 0 }] }, groupe: { titres: [{}], saisons: [{}, {}], olympiades: [{}, {}, {}] } })).toMatchObject({ records: 1, progres: 2, photo: 1, max: 2, titres: 1, saisons: 2, olympien: 3 })
  })
  it('range le mur et annonce la suite', () => {
    const de = (nb) => ({ nb, liste: [], jalons: [] })
    const mur = murBadges({ ...tout([]), partant: de(12), feu: de(10) })
    expect(mur.slice(0, 2)).toMatchObject([{ id: 'feu', niveau: 3, suite: null, texte: '10 victoires d’affilée' }, { id: 'partant', niveau: 2, suite: '50 matchs joués' }])
  })
  it('dit ce qui a compté, et quand chaque palier est tombé', () => {
    const mur = murBadges(tout(SOIREE))
    const badge = (id) => mur.find((b) => b.id === id)
    expect(badge('feu')).toMatchObject({ niveau: 1, etapes: [{ texte: '3 victoires d’affilée', le: '2026-12-03T20:00:00' }], recap: 'La plus belle série' })
    expect(badge('feu').liste.map((x) => x.texte)).toEqual(['Gagné contre Karim', 'Gagné contre Léo', 'Gagné contre Léo', 'Gagné contre Léo'])
    expect(badge('revanche').liste).toMatchObject([{ titre: 'Babyfoot', match: '2026-12-01T21:00:00d' }])
    expect(badge('bourreau')).toMatchObject({ niveau: 0, recap: 'Contre Léo', etapes: [] })
    expect(badge('curieux').liste.map((x) => x.titre)).toEqual(['Uno', 'Babyfoot'])
  })
  it('lit les trophées du groupe', () => {
    const donnees = {
      titres: [{ discipline_id: 'd', joueurs: ['m', 'l'], depuis: '2026-12-01', defenses: 0 }], champions: [{ joueur_id: 'm', saison: '2025-01-01' }, { joueur_id: 'l', saison: '2024-01-01' }], resultats: [], saisons: [], pronos: [],
      annees: [{ discipline_id: 'd', nom: '2025', places: [{ joueur: 'm', rang: 1 }, { joueur: 'l', rang: null }] }],
      olympiades: [{ id: 'o', nom: 'Narbonne', fin: '2026-02-02', close_le: 'x', participants: ['m', 'l'], equipes: [], epreuves: [{ id: 'e', classement: [{ joueurs: ['m'], rang: 1 }, { joueurs: ['l'], rang: 2 }] }] }],
    }
    const g = { id: 'g', saison: 'an', disciplines: [{ id: 'd', nom: 'Babyfoot', mode: 'match' }] }
    const noms = (id) => Object.fromEntries(Object.entries(gagnesDansGroupe({ groupe: g, donnees, joueurId: id })).map(([cle, liste]) => [cle, liste.map((x) => `${x.titre} ${x.texte ?? ''}`.trim())]))
    expect(noms('m')).toMatchObject({ saisons: ['Classement du groupe 2025', 'Babyfoot 2025'], olympiades: ['Narbonne'] })
    expect(noms('m').titres).toHaveLength(1)
    expect(noms('l')).toMatchObject({ saisons: ['Classement du groupe 2024'], olympiades: [] })
  })
})
