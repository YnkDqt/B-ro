import { describe, expect, it } from 'vitest'
import { BADGES, NIVEAUX, murBadges } from './badges.js'
import { gagnesDansGroupe } from './gagnes.js'
import { preuves } from './preuves.js'

const joueurs = [{ id: 'm', user_id: 'u', nom: 'Ynk' }, { id: 'l', user_id: 'v', nom: 'Léo' }, { id: 'k', invite: true, nom: 'Karim' }, { id: 'r', invite: true, nom: 'Roro' }]
const disciplines = [{ id: 'd', nom: 'Babyfoot' }, { id: 'e', nom: 'Uno' }]
const match = (jour, jeu, ...camps) => ({ id: jour + jeu, discipline_id: jeu, joue_le: jour, camps: camps.map(([id, rang], i) => ({ numero: i + 1, rang, score: null, camp_joueurs: [{ joueur_id: id }] })) })
const groupe = { titres: [], saisons: [], olympiades: [], objectifs: [], cartons: [], records: [] }
const gestes = { paris: [], annonces: [], mots: [], concours: [], tournois: [] }
const tout = (resultats, plus = {}) => preuves({ joueurs, disciplines, resultats, estSoi: (j) => j.user_id === 'u', persos: [], histo: null, gestes, groupe, ...plus })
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
    expect(de([], { persos: [perso], histo: { matchs: [{ id: 'q', le: '2026-12-01', max: 2 }, { id: 'z', le: '2026-12-02', max: 0 }] }, groupe: { ...groupe, titres: [{}], saisons: [{}, {}], olympiades: [{}, {}, {}] } })).toMatchObject({ records: 1, progres: 2, photo: 1, max: 2, titres: 1, saisons: 2, olympien: 3 })
  })
  it('a quatre niveaux de plus en plus durs pour chaque badge', () => {
    for (const { id, paliers } of BADGES) expect([id, paliers.length, paliers.every((p, i) => !i || p > paliers[i - 1])]).toEqual([id, NIVEAUX.length, true])
  })
  it('lit les scores serrés, les fannys et les titres arrachés', () => {
    const score = (jour, a, b) => { const m = match(jour, 'd', ['m', a > b ? 1 : 2], ['l', a > b ? 2 : 1]); m.camps[0].score = a; m.camps[1].score = b; return m }
    const jours = [[9, 10], [10, 9], [10, 0], [1, 0], [0, 10], [10, 8]].map(([a, b], i) => score(`2026-12-0${i + 1}T20:00:00`, a, b))
    expect(de(jours)).toMatchObject({ fil: 1, fanny: 1, tombeur: 2 })
  })
  it('voit tomber une bête noire, après cinq défaites de suite', () => {
    const suite = (defaites) => [...Array(defaites).fill(2), 1].map((rang, i) => match(`2026-12-${10 + i}T20:00:00`, 'd', ['m', rang], ['l', 3 - rang]))
    expect(de(suite(4)).bete).toBe(0)
    expect(tout(suite(5)).bete.liste[0].texte).toBe('Gagné contre Léo, après 5 défaites de suite contre Léo')
  })
  it('compte les semaines de suite, changement d’année compris', () => {
    const soirs = ['2026-12-08', '2026-12-21', '2026-12-27', '2026-12-28', '2027-01-04', '2027-01-20'].map((j) => match(`${j}T20:00:00`, 'd', ['m', 1], ['l', 2]))
    expect(de(soirs).fidele).toBe(3)
  })
  it('sépare la route et le trail, sans compter deux fois une marque apportée ailleurs', () => {
    const e = (id, valeur, plus) => ({ id, valeur, realise_le: '2026-12-01T10:00:00', discipline_id: 'x', groupe_id: 'g', ...plus })
    const perso = (nom, categorie, essais) => ({ record: { nom, categorie, unite: 'temps' }, progression: essais.slice(0, 1), essais })
    const persos = [perso('10 km', 'Course à pied', [e('1', 3000), e('2', 3000), e('3', 2900)]), { ...perso('Trail le plus dur', 'Course à pied', [e('4', 60.2, { distance_km: 41 })]), record: { nom: 'Trail le plus dur', categorie: 'Course à pied', unite: 'points', suffixe: 'km-effort' } }, perso('Semi-marathon', 'Course à pied', [e('6', 6000)]), perso('Marathon', 'Course à pied', [e('7', 13000)]), perso('50 m nage', 'Piscine', [e('5', 40)])]
    const v = tout([], { persos })
    expect(nombres(v)).toMatchObject({ marathonien: 1, traileur: 60.2 })
    expect(v.marathonien.liste.map((x) => x.titre)).toEqual(['Marathon'])
    expect(v.bornes.nb).toBeCloseTo(83.295)
    expect(murBadges(v).find((b) => b.id === 'traileur')).toMatchObject({ rang: 'Bronze', texte: '60,2 km-effort en trail' })
  })
  it('compte paris gagnés, paroles tenues, chambrages et concours', () => {
    const pari = (id, moi, autre) => ({ id, groupe_id: 'g', question: 'Il vient ?', options: ['Oui', 'Non'], gagnante: 1, verdict_le: '2026-12-01', mises: [{ joueur_id: 'm', choix: moi }, { joueur_id: 'l', choix: autre }] })
    const mot = (resultat_id, texte) => ({ groupe_id: 'g', resultat_id, performance_id: null, texte, cree_le: '2026-12-01', resultats: { discipline_id: 'd' }, performances: null })
    const v = tout([], { gestes: {
      ...gestes,
      paris: [pari('a', 1, 2), pari('b', 2, 1), pari('c', 1, 1)], annonces: [{ id: 'n', groupe_id: 'g', discipline_id: 'd', cree_le: '2026-12-01', tenue_le: '2026-12-03' }],
      mots: [mot('r1', 'Facile'), mot('r1', 'Encore'), mot('r2', 'Alors ?')], concours: [{ id: 'q', groupe_id: 'g', nom: 'Blind test', fini_le: '2026-12-31' }],
    } })
    expect(nombres(v)).toMatchObject({ flambeur: 1, parole: 1, gueule: 2, maitre: 1 })
    expect(v.flambeur.liste[0]).toMatchObject({ titre: 'Il vient ?', texte: 'Oui' })
  })
  it('range le mur et annonce la suite', () => {
    const de = (nb) => ({ nb, liste: [], jalons: [] })
    const mur = murBadges({ ...tout([]), partant: de(12), feu: de(10) })
    expect(mur.slice(0, 2)).toMatchObject([{ id: 'feu', niveau: 3, rang: 'Or', suite: '15 victoires d’affilée', texte: '10 victoires d’affilée' }, { id: 'partant', niveau: 1, rang: 'Bronze', suite: '50 matchs joués' }])
  })
  it('dit ce qui a compté, et quand chaque palier est tombé', () => {
    const mur = murBadges(tout(SOIREE))
    const badge = (id) => mur.find((b) => b.id === id)
    expect(badge('feu')).toMatchObject({ niveau: 1, etapes: [{ nom: 'Bronze', texte: '3 victoires d’affilée', fait: true, le: '2026-12-03T20:00:00' }, { fait: false, le: null }, {}, {}], recap: 'La plus belle série' })
    expect(badge('feu').liste.map((x) => x.texte)).toEqual(['Gagné contre Karim', 'Gagné contre Léo', 'Gagné contre Léo', 'Gagné contre Léo'])
    expect(badge('revanche').liste).toMatchObject([{ titre: 'Babyfoot', match: '2026-12-01T21:00:00d' }])
    expect(badge('bourreau')).toMatchObject({ niveau: 0, recap: 'Contre Léo', rang: null })
    expect(badge('curieux').liste.map((x) => x.titre)).toEqual(['Uno', 'Babyfoot'])
  })
  it('lit les objectifs réussis, les années pleines et les records tenus', () => {
    const but = (id, annee, atteint_le, groupes = ['g']) => ({ id, user_id: 'u', annee, atteint_le, groupes, genre: 'total', nom: `But ${id}`, cible: 1, unite: 'points', suffixe: null })
    const g = { id: 'g', saison: 'an', joueurs, disciplines: [{ id: 'x', nom: 'Pompes', mode: 'performance', unite: 'points' }, { id: 'y', nom: 'Vieux', mode: 'performance', unite: 'points', archivee: true }] }
    const record = (id, discipline_id, en_cours) => ({ id, discipline_id, joueur_id: 'm', valeur: 40, realise_le: '2026-05-01', en_cours })
    const donnees = {
      titres: [], champions: [], resultats: [], saisons: [], pronos: [], annees: [], olympiades: [], historique: [record('1', 'x', true), record('2', 'x', false), record('3', 'y', true)],
      annuels: [but('a', 2026, '2026-06-01'), but('b', 2026, '2026-03-01'), but('c', 2026, '2026-09-01', []), but('d', 2027, '2027-01-01'), but('e', 2027, null), but('f', 2025, '2025-02-01')],
    }
    const vu = (userId) => gagnesDansGroupe({ groupe: g, donnees, joueurId: 'm', userId })
    expect(vu('u').objectifs.map((x) => x.titre)).toEqual(['But f', 'But b', 'But a', 'But c', 'But d'])
    expect(vu('u').cartons).toMatchObject([{ titre: '2026', texte: '3 objectifs sur 3', le: '2026-09-01' }])
    expect(vu('u').records).toMatchObject([{ titre: 'Pompes', texte: '40' }])
    expect([vu('v').objectifs.length, vu('v').cartons.length]).toEqual([4, 0])
  })
  it('compte les tournois gagnés, pas ceux en cours ni ceux des autres', () => {
    const r = (cle, a, b) => ({ ...match(`2026-12-01T2${cle.at(-1)}:00:00`, 'd', [a, 1], [b, 2]), statut: 'confirme', tournoi_match: cle })
    const t = (id, resultats) => ({ id, groupe_id: 'g', discipline_id: 'd', formule: 'arbre', camps: [['m'], ['l'], ['k']], resultats })
    const v = tout([], { gestes: { ...gestes, tournois: [t('a', [r('a-0-1', 'l', 'k'), r('a-1-0', 'm', 'l')]), t('b', [r('a-0-1', 'l', 'k')]), t('c', [r('a-0-1', 'l', 'k'), r('a-1-0', 'l', 'm')])] } })
    expect(v.tournoi.liste).toMatchObject([{ cle: 'a', titre: 'Babyfoot', texte: '3 joueurs' }])
  })
  it('lit les trophées du groupe', () => {
    const donnees = {
      titres: [{ discipline_id: 'd', joueurs: ['m', 'l'], depuis: '2026-12-01', defenses: 0 }], champions: [{ joueur_id: 'm', saison: '2025-01-01' }, { joueur_id: 'l', saison: '2024-01-01' }], resultats: [], saisons: [], pronos: [], annuels: [], historique: [],
      annees: [{ discipline_id: 'd', nom: '2025', places: [{ joueur: 'm', rang: 1 }, { joueur: 'l', rang: null }] }],
      olympiades: [{ id: 'o', nom: 'Narbonne', fin: '2026-02-02', close_le: 'x', participants: ['m', 'l'], equipes: [], epreuves: [{ id: 'e', classement: [{ joueurs: ['m'], rang: 1 }, { joueurs: ['l'], rang: 2 }] }] }],
    }
    const g = { id: 'g', saison: 'an', disciplines: [{ id: 'd', nom: 'Babyfoot', mode: 'match' }], joueurs }
    const noms = (id) => Object.fromEntries(Object.entries(gagnesDansGroupe({ groupe: g, donnees, joueurId: id })).map(([cle, liste]) => [cle, liste.map((x) => `${x.titre} ${x.texte ?? ''}`.trim())]))
    expect(noms('m')).toMatchObject({ saisons: ['Classement du groupe 2025', 'Babyfoot 2025'], olympiades: ['Narbonne'] })
    expect(noms('m').titres).toHaveLength(1)
    expect(noms('l')).toMatchObject({ saisons: ['Classement du groupe 2024'], olympiades: [] })
  })
})
