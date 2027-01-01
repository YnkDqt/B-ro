import { describe, expect, it } from 'vitest'
import { enumerer } from '../groupes/joueurs.js'
import { anneeAProposer, anneeAvant, anneesDuJeu, avantLibre, champions, gagnants, suite } from './calcul.js'

const janvier = new Date(2027, 0, 1)
const cde = { id: 'd', nom: 'Championnat des Étoiles', modele: 'cde' }

describe('les noms d’années', () => {
  it('remonte le temps', () => expect(['25/26', '00/01', '2024', 'Narbonne'].map(anneeAvant)).toEqual(['24/25', '99/00', '2023', null]))
  it('enchaîne en sautant ce qui est noté', () => expect([avantLibre('25/26', ['24/25', '23/24']), avantLibre('25/26', []), avantLibre('Narbonne', [])]).toEqual(['22/23', '24/25', null]))
  it('propose la suivante à noter', () => {
    expect(anneeAProposer([], true, janvier)).toBe('25/26')
    expect(anneeAProposer([], false, janvier)).toBe('2026')
    expect(anneeAProposer(['24/25', '25/26', 'Narbonne'], true, janvier)).toBe('23/24')
    expect(anneeAProposer(['00/01', '99/00'], true, janvier)).toBe('98/99')
  })
})

describe('les années d’un jeu', () => {
  const notees = [{ id: 'a', discipline_id: 'd', nom: '16/17', places: [{ joueur: 'y', rang: 1 }, { joueur: 'r', rang: null }] }, { id: 'x', discipline_id: 'autre', nom: '17/18', places: [] }]
  const match = (id, joue_le, statut = 'confirme') => ({ id, discipline_id: 'd', statut, joue_le, camps: [{ rang: 2, camp_joueurs: [{ joueur_id: 'y' }] }, { rang: 1, camp_joueurs: [{ joueur_id: 'r' }] }] })
  it('ajoute les classements finaux d’un jeu qui dure une saison', () => {
    const lues = anneesDuJeu(notees, [match('m', '2026-05-20T12:00:00Z'), match('m2', '2026-05-19T12:00:00Z'), match('n', '2017-06-01T12:00:00Z'), match('o', '2025-05-20T12:00:00Z', 'en_attente')], cde)
    expect(lues.map((a) => [a.nom, gagnants(a)])).toEqual([['25/26', ['r']], ['16/17', ['y']]])
  })
  it('mais pas les matchs d’un jeu ordinaire', () => expect(anneesDuJeu(notees, [match('m', '2026-05-20T12:00:00Z')], { id: 'd', nom: 'Perudo' })).toHaveLength(1))
  it('garde le nom de la saison qu’un match a finie, même sorti des derniers matchs', () => {
    const saisons = [{ discipline_id: 'd', nom: 'Euro 2028', resultat: match('m', '2026-05-20T12:00:00Z') }, { discipline_id: 'd', nom: '26/27', resultat: null }]
    expect(anneesDuJeu([], [match('m', '2026-05-20T12:00:00Z')], cde, saisons).map((a) => a.nom)).toEqual(['Euro 2028'])
    expect(anneesDuJeu([], [], cde, saisons)).toHaveLength(1)
  })
  it('dit la suite sans inventer de place', () => {
    const nom = (id) => id.toUpperCase()
    expect(suite({ places: [{ joueur: 'y', rang: 1 }, { joueur: 'r', rang: null }, { joueur: 'd', rang: null }] }, nom, enumerer)).toBe('Avec R et D')
    expect(suite({ places: [{ joueur: 'y', rang: 1 }, { joueur: 'r', rang: 2 }] }, nom, enumerer)).toBe('Puis R (2e)')
    expect(suite({ places: [{ joueur: 'y', rang: 1 }] }, nom, enumerer)).toBe('')
  })
  it('compte les titres, partagés compris', () => {
    expect(champions([{ nom: '24/25', gagnants: ['y'] }, { nom: '23/24', gagnants: ['r', 'y'] }, { nom: '22/23', gagnants: [] }])).toEqual([{ joueur: 'y', annees: ['24/25', '23/24'] }, { joueur: 'r', annees: ['23/24'] }])
  })
})
