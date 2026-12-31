import { describe, expect, it } from 'vitest'
import { evenements, parJour, titreMatch } from './evenements.js'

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
      resultats: [duo('m', 'l', 10, 8, '2026-12-05T10:00:00Z')], performances: [{ id: 'p', joueur_id: 'l', saisi_le: '2026-12-05T12:00:00Z' }], historique: [{ id: 'p' }],
      annuels: [{ user_id: 'u1', id: 'a', annee: 2026, genre: 'total', nom: 'Courir', cible: 100, suffixe: 'km', unite: 'points', cree_le: '2026-12-02T10:00:00Z', atteint_le: '2026-12-06T10:00:00Z', groupes: ['g'] }, { user_id: 'u1', id: 'b', groupes: [] }],
      atteints: [], objectifs: [], paris: [{ id: 'q', question: 'Pluie ?', options: ['Oui', 'Non'], statut: 'resolu', gagnante: 2, cree_par: 'u1', cree_le: '2026-12-04T10:00:00Z' }],
      defis: [{ id: 'f', discipline_id: 'd', auteur_id: 'm', cible_id: 'l', etat: 'en_cours', cree_le: '2026-12-03T10:00:00Z' }], soiree: null,
    }
    const liste = evenements({ groupe, donnees, moiId: 'm' })
    expect(liste.map((e) => e.titre)).toEqual(['Objectif 2026 tenu pour toi', 'Record pour Léo', 'Un de plus pour toi', 'Pluie ?', 'Tu défies Léo', 'Tu t’engages pour 2026', 'Te voilà dans la bande'])
    expect(liste[3].texte).toBe('Pari terminé : Non.')
    expect(parJour(liste.slice(1), new Date('2026-12-05T20:00:00Z')).map((j) => j.liste.length)).toEqual([2, 1, 1, 1, 1])
  })
})
