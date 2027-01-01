import { describe, expect, it } from 'vitest'
import { classement, colle, concoursAMontrer, donner, evidentes, lireQuestions, notesPossibles, titreQuestion } from './calcul.js'

describe('lire les questions', () => {
  it('à deviner : une réponse par ligne, sans numéro ni tiret', () => {
    expect(lireQuestions('1. Cannelle\n\n- Cumin\n2) 7 épices', true)).toEqual([{ reponse: 'Cannelle' }, { reponse: 'Cumin' }, { reponse: '7 épices' }])
  })
  it('questions : réponse après « = » ou après le point d’interrogation', () => {
    expect(lireQuestions('Capitale de l’Australie ? Canberra\n3 x 4 = 12\nQui chante ?\nLe plus beau', false)).toEqual([
      { texte: 'Capitale de l’Australie ?', reponse: 'Canberra' }, { texte: '3 x 4', reponse: '12' }, { texte: 'Qui chante ?', reponse: '' }, { texte: 'Le plus beau', reponse: '' }])
  })
  it('nomme par le texte ou le numéro', () => {
    expect([titreQuestion({ texte: null }, 2), titreQuestion({ texte: 'Qui ?' }, 0)]).toEqual(['N° 3', '1. Qui ?'])
  })
})

describe('corriger', () => {
  it('reconnaît accents, articles, une faute de frappe et les variantes', () => {
    expect(['canelle', 'La Cannelle !', 'cannele', 'cannelles'].every((r) => colle(r, 'Cannelle'))).toBe(true)
    expect(colle('chlorophylle', 'Menthe / Chlorophylle')).toBe(true)
    expect([colle('muscade', 'Cannelle'), colle('bain', 'Pain'), colle('', 'Pain'), colle('pain', null), colle('1988', '1989')]).toEqual([false, false, false, false, false])
  })
  const q = { points: 2, reponse: 'Cannelle', reponses: [{ camp: 'a', texte: 'canelle', points: null }, { camp: 'b', texte: 'Muscade', points: null }, { camp: 'c', texte: 'la muscade', points: null }, { camp: 'd', texte: 'Cannelle', points: 0 }] }
  it('propose les évidentes sans toucher à ce qui est corrigé', () => expect(evidentes(q)).toEqual({ a: 2 }))
  it('même réponse, mêmes points', () => {
    expect(donner(q, 'b', 1)).toEqual({ b: 1, c: 1 })
    expect(donner(q, 'e', 2)).toEqual({ e: 2 })
  })
  it('donne les notes possibles', () => {
    expect([notesPossibles({ points: 1 }, true), notesPossibles({ points: 3 }, true), notesPossibles({ points: 2 }, false)].map((l) => l.map((n) => n.id))).toEqual([[0, 1], [0, 2, 3], [0, 1, 2]])
  })
})

describe('classer et montrer', () => {
  it('partage les places', () => expect(classement([{ id: 'a', total: 2 }, { id: 'b', total: 5 }, { id: 'c', total: 5 }]).map((c) => c.id + c.rang)).toEqual(['b1', 'c1', 'a3']))
  it('cache une préparation aux joueurs', () => {
    const liste = [{ id: 1, statut: 'prepare', anime_par: 'moi' }, { id: 2, statut: 'prepare', anime_par: 'x' }, { id: 3, statut: 'en_cours', anime_par: 'x' }, { id: 4, statut: 'fini', anime_par: 'moi' }]
    expect(concoursAMontrer(liste, 'moi').map((c) => c.id)).toEqual([1, 3])
  })
})
