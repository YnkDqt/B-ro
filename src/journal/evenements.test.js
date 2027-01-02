import { describe, expect, it } from 'vitest'
import { correspond, evenements, parJour, reunir, titreMatch } from './evenements.js'

const match = (id, joue_le, camps) => ({ id, statut: 'confirme', joue_le, camps: camps.map(([joueurs, rang, score = null], i) => ({ numero: i + 1, rang, score, camp_joueurs: joueurs.map((joueur_id) => ({ joueur_id })) })) })
const nom = (id) => ({ m: 'toi', l: 'Léo', k: 'Karim' })[id]
const duo = (g, p, a, b, jour = '1') => match(`${g}${p}${jour}`, jour, [[[g], 1, a], [[p], 2, b]])

describe('journal', () => {
  it('chambre selon le match', () => {
    const t = (r, avant = []) => titreMatch(r, avant, nom)
    expect(t(match('n', '1', [[['m'], 1], [['l'], 1]]))).toBe('Personne ne lâche rien')
    expect(t(duo('m', 'l', 10, 0))).toBe('Zéro pointé pour Léo')
    expect(t(duo('m', 'l', 10, 9))).toBe('À un point près')
    expect(t(duo('l', 'm', 10, 3))).toBe('Balade de santé pour Léo')
    expect(t(duo('m', 'l', 1, 0))).toBe('Un de plus pour toi')
    expect(t(match('x', '1', [[['k'], 1], [['l'], 2], [['m'], 3]]))).toBe('Tout le monde derrière Karim')
  })
  it('ne lit pas le temps d’une course comme des points', () => {
    const t = (a, b) => titreMatch(duo('m', 'l', a, b), [], nom, true)
    expect([t(3150, 3155), t(3150, 9000)]).toEqual(['Au sprint pour toi', 'Un de plus pour toi'])
  })
  it('repère les séries et les revanches', () => {
    const avant = [duo('m', 'k', 10, 8, '3'), duo('l', 'k', 10, 2, '2'), duo('m', 'l', 10, 8, '1')]
    expect(titreMatch(duo('m', 'l', 10, 8, '4'), avant, nom)).toBe('3 victoires d’affilée pour toi')
    expect(titreMatch(duo('l', 'm', 10, 8, '4'), avant, nom)).toBe('Revanche prise pour Léo')
  })
  it('mélange tout, du plus récent au plus ancien, par jour', () => {
    const groupe = {
      id: 'g', joueurs: [{ id: 'm', user_id: 'u1', nom: 'Ynk' }, { id: 'l', user_id: null, nom: 'Léo' }], disciplines: [{ id: 'd', nom: 'Sieste', unite: 'temps', sens: 'max' }],
      membres: [{ user_id: 'u1', statut: 'actif', rejoint_le: '2026-12-01T10:00:00Z' }],
    }
    const donnees = {
      resultats: [duo('m', 'l', 10, 8, '2026-12-05T10:00:00Z')], performances: [{ id: 'p', joueur_id: 'l', saisi_le: '2026-12-05T12:00:00Z' }, { id: 'pp', joueur_id: 'm', saisi_le: '2026-12-05T13:00:00Z', statut: 'conteste', perso: true }], historique: [{ id: 'p' }], annonces: [],
      olympiades: [], pronos: [], saisons: [], concours: [],
      tournois: [{ id: 't', discipline_id: 'd', formule: 'arbre', camps: [['m'], ['l'], ['k']], cree_par: 'u1', cree_le: '2026-11-01T10:00:00Z', resultats: [] }],
      annuels: [{ user_id: 'u1', id: 'a', annee: 2026, genre: 'total', nom: 'Courir', cible: 100, suffixe: 'km', unite: 'points', cree_le: '2026-12-02T10:00:00Z', atteint_le: '2026-12-06T10:00:00Z', groupes: ['g'] }, { user_id: 'u1', id: 'b', groupes: [] }],
      mots: [{ id: 'w', objectif_id: 'a', auteur: 'u1', texte: 'Respect.', cree_le: '2026-11-02T10:00:00Z' }], atteints: [], objectifs: [], paris: [{ id: 'q', question: 'Pluie ?', options: ['Oui', 'Non'], statut: 'resolu', gagnante: 2, cree_par: 'u1', cree_le: '2026-12-04T10:00:00Z' }],
      defis: [{ id: 'f', discipline_id: 'd', auteur_id: 'm', cible_id: 'l', etat: 'en_cours', cree_le: '2026-12-03T10:00:00Z' }], soiree: null,
    }
    const liste = evenements({ groupe, donnees, moiId: 'm' })
    expect(liste.map((e) => e.titre)).toEqual(['Objectif 2026 tenu pour toi', 'Record pour Léo', 'Un de plus pour toi', 'Pluie ?', 'Tu défies Léo', 'Tu t’engages pour 2026', 'Te voilà dans la bande', 'Un mot de toi pour toi', 'Tournoi lancé : Sieste'])
    const trouve = (texte) => liste.filter((e) => correspond(e, texte)).map((e) => e.titre)
    expect([trouve('leo'), trouve('ynk léo'), trouve('tarot')]).toEqual([['Record pour Léo', 'Un de plus pour toi', 'Tu défies Léo', 'Tournoi lancé : Sieste'], ['Un de plus pour toi', 'Tournoi lancé : Sieste'], []])
    expect(liste[3].texte).toBe('Pari terminé : Non.')
    expect(parJour(liste.slice(1), new Date('2026-12-05T20:00:00Z')).map((j) => j.liste.length)).toEqual([2, 1, 1, 1, 1, 1, 1])
  })
  it('réunit plusieurs groupes sans répéter un objectif', () => {
    const [a, b] = [{ id: 'g', nom: 'Vacances' }, { id: 'h', nom: 'Bureau' }]
    const annuel = { id: 'annuel-1', genre: 'annuel', date: '2026-12-03' }
    const r = reunir([{ groupe: a, liste: [annuel, { id: 'membre-u', genre: 'vie', date: '2026-12-01' }] }, { groupe: b, liste: [annuel, { id: 'membre-u', genre: 'vie', date: '2026-12-02' }], app: 'B' }])
    expect(r.map((e) => [e.cle, e.groupe, e.app])).toEqual([['g-annuel-1', 'Vacances', undefined], ['h-membre-u', 'Bureau', 'B'], ['g-membre-u', 'Vacances', undefined]])
  })
})

describe('mots sur un match ou une marque', () => {
  it('mènent à ce dont ils parlent', () => {
    const groupe = { id: 'g', disciplines: [{ id: 'd', nom: 'Babyfoot' }], membres: [], joueurs: [{ id: 'a', user_id: 'ua', nom: 'Ana' }, { id: 'b', user_id: 'ub', nom: 'Bob' }] }
    const camp = (rang, j) => ({ numero: rang, rang, score: null, camp_joueurs: [{ joueur_id: j }] })
    const vides = Object.fromEntries(['performances', 'historique', 'atteints', 'tournois', 'olympiades', 'concours', 'pronos', 'saisons', 'annonces', 'annuels', 'defis', 'paris', 'objectifs'].map((c) => [c, []]))
    const donnees = { ...vides, soiree: null, resultats: [{ id: 'r', discipline_id: 'd', statut: 'confirme', joue_le: '2027-01-01T10:00:00Z', camps: [camp(1, 'a'), camp(2, 'b')] }],
      mots: [{ id: 'm', resultat_id: 'r', auteur: 'ub', texte: 'Chance.', cree_le: '2027-01-01T11:00:00Z' }, { id: 'n', resultat_id: 'parti', auteur: 'ub', texte: 'Rien.', cree_le: '2027-01-01T11:00:00Z' }] }
    const e = evenements({ groupe, donnees, moiId: 'a' })
    expect(e.map((x) => x.id)).toEqual(['mot-m', 'r'])
    expect(e[0]).toMatchObject({ titre: 'Bob chambre', texte: '«\u00a0Chance.\u00a0» (Babyfoot)', voir: { genre: 'match', id: 'r' } })
  })
})
