import { describe, expect, it } from 'vitest'
import { aApporter, chiffres, coteACote, monEcart, recordsPerso, situation } from './bilan.js'

const course = (id, groupe_id, nom = '10 km') => ({ id, groupe_id, nom, mode: 'performance', unite: 'temps', sens: 'min', categorie: 'Course à pied', suffixe: null })
const disciplines = [course('d1', 'g1'), course('d2', 'g2', '10 KM'), { id: 'd3', groupe_id: 'g1', nom: 'Pompes', mode: 'performance', unite: 'points', sens: 'max', suffixe: null }]
const perf = (id, discipline_id, valeur, realise_le, plus) => ({ id, discipline_id, valeur, realise_le, statut: 'confirme', preuve_chemin: null, preuve_par: null, ...plus })
const persos = (...performances) => recordsPerso({ disciplines, performances, userId: 'u1' })

describe('recordsPerso', () => {
  it('réunit le même record de deux groupes et garde la progression', () => {
    const [dix, ...reste] = persos(perf('b', 'd2', 2900, '2026-03-01'), perf('a', 'd1', 3000, '2026-01-01'), perf('c', 'd1', 2950, '2026-04-01'))
    expect(reste).toEqual([])
    expect(dix.progression.map((p) => p.id)).toEqual(['a', 'b'])
    expect(dix.connus).toEqual(['g2'])
  })
  it('ignore une photo prise par un autre', () => {
    expect(persos(perf('a', 'd1', 3000, '2026-01-01', { preuve_chemin: 'x', preuve_par: 'u2' }))[0].photo).toBeNull()
  })
  it('garde une marque refusée par le groupe', () => {
    const [dix] = persos(perf('a', 'd1', 3000, '2026-01-01'), perf('b', 'd1', 2900, '2026-02-01', { statut: 'conteste' }))
    expect(dix.meilleure.id).toBe('b')
    expect(situation(dix, { groupe: { id: 'g1', nom: 'Bande', disciplines }, historique: [] })).toBe('Refusé dans Bande, compte pour toi')
  })
})

describe('trail', () => {
  const trail = { id: 't1', groupe_id: 'g1', nom: 'Trail', mode: 'performance', unite: 'points', sens: 'max', suffixe: 'km-effort' }
  it('à effort égal, le temps fait la meilleure marque et l’écart', () => {
    const [mien] = recordsPerso({ disciplines: [trail], userId: 'u1', performances: [perf('a', 't1', 60, '2026-01-01', { duree_s: null }), perf('b', 't1', 60, '2026-02-01', { duree_s: 7500 }), perf('c', 't1', 60, '2026-03-01', { duree_s: 7800 })] })
    expect(mien.progression.map((p) => p.id)).toEqual(['a', 'b'])
    const face = (duree_s) => situation(mien, { groupe: { id: 'g9', nom: 'Bande', disciplines: [trail] }, historique: [{ discipline_id: 't1', valeur: 60, duree_s, joueur_id: 'l', en_cours: true }], moiId: 'm', nom: () => 'Léo' })
    expect([face(7200), face(7500), face(null)]).toEqual(['À 5:00 de Léo', 'Même marque que Léo', 'Mieux que le record de Bande'])
  })
})

describe('aApporter', () => {
  const groupe = (plus) => ({ id: 'g3', nom: 'Boulot', disciplines: [], idees_cachees: [], ...plus })
  const miens = persos(perf('a', 'd1', 3000, '2026-01-01', { preuve_chemin: 'x', preuve_par: 'u1' }), perf('b', 'd3', 40, '2026-01-02'))
  it('propose mes marques, sur l’idée du groupe ou un record à créer', () => {
    expect(aApporter(miens, groupe()).map((p) => [p.record.nom, p.cible.idee, p.photo])).toEqual([['10 km', true, 'x'], ['Pompes', true, null]])
    expect(aApporter(miens, groupe({ disciplines: [{ ...course('d9'), archivee: false }] }))[0].cible.id).toBe('d9')
  })
  it('laisse de côté ce qui est déjà noté ici, retiré, ou mesuré autrement', () => {
    expect(aApporter(miens, groupe({ id: 'g1' }))).toEqual([])
    expect(aApporter(miens, groupe({ idees_cachees: ['10 km', 'pompes'] }))).toEqual([])
    expect(aApporter(miens, groupe({ disciplines: [{ ...course('d9'), sens: 'max' }] })).map((p) => p.record.nom)).toEqual(['Pompes'])
  })
  it('ne repropose pas une marque déjà apportée', () => {
    const deux = persos(perf('a', 'd1', 3000, '2026-01-01'), perf('b', 'd2', 3000, '2026-01-01'))
    expect(aApporter(deux, groupe({ id: 'g2' }))).toEqual([])
  })
})

describe('situation', () => {
  const [dix] = persos(perf('a', 'd1', 3000, '2026-01-01'))
  const face = (valeur, joueur_id = 'l') => situation(dix, { groupe: { nom: 'Bande', disciplines }, historique: valeur ? [{ discipline_id: 'd1', valeur, joueur_id, en_cours: true }] : [], moiId: 'm', nom: () => 'Léo' })
  it('dit où j’en suis face au groupe', () => {
    expect([face(null), face(3000, 'm'), face(2920), face(3100), face(3000)])
      .toEqual(['Pas encore de record dans Bande', 'Record de Bande', 'À 1:20 de Léo', 'Mieux que le record de Bande', 'Même marque que Léo'])
  })
  it('dit ce qui manque à une marque déjà notée ici', () => {
    const ici = (plus, valeur) => situation(persos(perf('a', 'd1', 3000, '2026-01-01', plus))[0], { groupe: { id: 'g1', nom: 'Bande', disciplines }, historique: valeur ? [{ discipline_id: 'd1', valeur, joueur_id: 'l', en_cours: true }] : [], moiId: 'm', nom: () => 'Léo' })
    expect(ici()).toBe('Il manque ta photo pour prendre le record de Bande')
    expect(ici({ preuve_chemin: 'x', statut: 'en_attente' }, 3100)).toBe('Record de Bande : en attente d’un pote')
    expect(ici({}, 2920)).toBe('À 1:20 de Léo')
  })
})

describe('comparer', () => {
  const miens = persos(perf('a', 'd1', 3000, '2026-01-01'), perf('b', 'd3', 40, '2026-01-02'))
  it('dit ce qui manque à ma marque', () => {
    const actuel = (valeur, joueur_id = 'l') => ({ valeur, joueur_id })
    expect([2967, 3100, 3000].map((v) => monEcart(miens, disciplines[0], actuel(v), 'm'))).toEqual(['Toi 50:00. Il te manque 33\u00a0s', 'Toi 50:00. Tu fais mieux', 'Toi 50:00. Même marque'])
    expect([monEcart(miens, disciplines[0], actuel(3000, 'm'), 'm'), monEcart(miens, disciplines[0], null, 'm'), monEcart([], disciplines[0], actuel(1), 'm')]).toEqual([null, null, null])
  })
  it('met nos records côte à côte', () => {
    const siens = persos(perf('c', 'd2', 2967, '2026-01-01'), perf('d', 'd3', 30, '2026-01-02'))
    expect(coteACote(miens, siens).map((f) => [f.record.nom, f.devant, f.mot])).toEqual([['10 KM', 'lui', 'Il te manque 33\u00a0s'], ['Pompes', 'moi', 'Tu as 10 d’avance']])
    expect(coteACote(miens.slice(0, 1), siens)).toHaveLength(1)
  })
})

describe('chiffres', () => {
  const joueurs = [{ id: 'm1', user_id: 'u1', nom: 'Ynk' }, { id: 'm2', user_id: 'u1', nom: 'Ynk' }, { id: 'l1', user_id: 'u2', nom: 'Léo' }, { id: 'l2', user_id: 'u2', nom: 'Leo' }, { id: 'k', user_id: null, invite: true, nom: 'Karim' }, { id: 'x', user_id: null, invite: false, nom: 'Ancien membre' }]
  const jeux = [{ id: 'b1', nom: 'Babyfoot' }, { id: 'b2', nom: 'babyfoot' }, { id: 'f', nom: 'Fléchettes' }]
  const match = (joue_le, discipline_id, ...camps) => ({ id: joue_le, joue_le, discipline_id, camps: camps.map(([id, rang], numero) => ({ numero, rang, score: null, camp_joueurs: [{ joueur_id: id }] })) })
  it('réunit les groupes : une personne et un jeu gardent leur identité', () => {
    const r = chiffres({ joueurs, disciplines: jeux, estSoi: (j) => j.user_id === 'u1', resultats: [
      match('2026-01-04', 'f', ['m1', 2], ['k', 1]), match('2026-01-03', 'b1', ['m1', 1], ['x', 2]), match('2026-01-02', 'b2', ['m2', 1], ['l2', 2]),
      match('2026-01-01', 'b1', ['m1', 1], ['l1', 2]), match('2026-01-05', 'b1', ['k', 1], ['l1', 2]),
    ] })
    expect([r.matchs, r.victoires, r.serie, r.jeu.nb, r.jeu.nom]).toEqual([4, 3, 3, 3, 'Babyfoot'])
    expect(r.victime).toEqual({ nom: 'Léo', gagnes: 2, perdus: 0 })
    expect(r.beteNoire).toEqual({ nom: 'Karim', gagnes: 0, perdus: 1 })
  })
  it('une co-victoire compte, une égalité générale non', () => {
    const r = chiffres({ joueurs, disciplines: jeux, estSoi: (j) => j.user_id === 'u1', resultats: [match('2026-01-01', 'b1', ['m1', 1], ['k', 1])] })
    expect([r.matchs, r.victoires, r.victime, r.beteNoire]).toEqual([1, 0, null, null])
    const co = chiffres({ joueurs, disciplines: jeux, estSoi: (j) => j.user_id === 'u1', resultats: [match('2026-01-01', 'b1', ['m1', 1], ['k', 1], ['l1', 3])] })
    expect([co.victoires, co.serie, co.victime.nom]).toEqual([1, 1, 'Léo'])
  })
})
