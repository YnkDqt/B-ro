import { describe, expect, it } from 'vitest'
import { construireCamps, dernieresEquipes, droitsSur, equipesDe, erreurSaisie, texteScore } from './regles.js'

const camp = (numero, rang, score, js) => ({ numero, rang, score, camp_joueurs: js.map((joueur_id) => ({ joueur_id })) })
const joueurs = [{ id: 'j1', user_id: 'u1' }, { id: 'j2', user_id: 'u2' }, { id: 'j3', user_id: 'u3' }, { id: 'j4', user_id: 'u4' }, { id: 'j5', user_id: null }]
const res = (over = {}) => ({ id: 'r', discipline_id: 'd1', statut: 'en_attente', saisi_par: 'u1',
  camps: [camp(1, 1, 10, ['j1', 'j2']), camp(2, 2, 7, ['j3', 'j4'])], ...over })

describe('construireCamps', () => {
  it('donne le rang 1 au gagnant', () => {
    expect(construireCamps({ equipes: [['j1'], ['j2']], gagnant: 1, scores: [4, 10] })).toEqual([
      { joueurs: ['j1'], rang: 2, score: 4 }, { joueurs: ['j2'], rang: 1, score: 10 }])
  })
  it('égalité : rang 1 partout, scores vides par défaut', () => {
    expect(construireCamps({ equipes: [['j1'], ['j2']], gagnant: 'egalite' }).map((c) => [c.rang, c.score])).toEqual([[1, null], [1, null]])
  })
})

describe('erreurSaisie', () => {
  it('exige des équipes complètes et distinctes', () => {
    expect(erreurSaisie({ equipes: [['j1'], ['']], gagnant: 0 })).toMatch(/Complète/)
    expect(erreurSaisie({ equipes: [['j1'], ['j1']], gagnant: 0 })).toMatch(/deux équipes/)
  })
  it('exige un gagnant', () => {
    expect(erreurSaisie({ equipes: [['j1'], ['j2']], gagnant: null })).toMatch(/gagné/)
    expect(erreurSaisie({ equipes: [['j1'], ['j2']], gagnant: 'egalite' })).toBeNull()
  })
})

describe('affichage', () => {
  it('score et équipes dans l’ordre de saisie', () => {
    const r = res({ camps: [camp(2, 2, null, ['j3']), camp(1, 1, 10, ['j1'])] })
    expect(texteScore(r)).toBe('10 / –')
    expect(equipesDe(r)).toEqual([['j1'], ['j3']])
    expect(texteScore(res({ camps: [camp(1, 1, null, ['j1']), camp(2, 2, null, ['j2'])] }))).toBeNull()
  })
})

describe('droitsSur', () => {
  it('un adversaire confirme, pas l’auteur ni son coéquipier', () => {
    expect(droitsSur(res(), joueurs, 'u3').peutConfirmer).toBe(true)
    expect(droitsSur(res(), joueurs, 'u1').peutConfirmer).toBe(false)
    expect(droitsSur(res(), joueurs, 'u2').peutConfirmer).toBe(false)
  })
  it('auteur hors match : tout participant confirme', () => {
    expect(droitsSur(res({ saisi_par: 'u9' }), joueurs, 'u2').peutConfirmer).toBe(true)
  })
  it('un non-joueur ne fait rien', () => {
    const d = droitsSur(res(), joueurs, 'u9')
    expect(d.joue || d.peutConfirmer || d.peutCorriger || d.peutAnnuler).toBe(false)
  })
  it('annulation par l’auteur tant que non confirmé ; correction même confirmé', () => {
    expect(droitsSur(res({ statut: 'conteste' }), joueurs, 'u1').peutAnnuler).toBe(true)
    expect(droitsSur(res({ statut: 'confirme' }), joueurs, 'u1').peutAnnuler).toBe(false)
    expect(droitsSur(res({ statut: 'confirme' }), joueurs, 'u3').peutCorriger).toBe(true)
    expect(droitsSur(res({ statut: 'confirme' }), joueurs, 'u3').peutConfirmer).toBe(false)
  })
})

describe('dernieresEquipes', () => {
  it('reprend le dernier match de la discipline, mon équipe d’abord', () => {
    const liste = [res({ discipline_id: 'd2' }), res(), res({ camps: [camp(1, 1, 1, ['j5']), camp(2, 2, 0, ['j1'])] })]
    expect(dernieresEquipes(liste, 'd1', 'j3')).toEqual([['j3', 'j4'], ['j1', 'j2']])
    expect(dernieresEquipes(liste, 'd3', 'j1')).toBeNull()
  })
})
