import { describe, expect, it } from 'vitest'
import { mesPhrases, phrasesMarque, phrasesMatch } from './chambrage.js'

const camp = (rang, ...joueurs) => ({ numero: rang, rang, score: null, camp_joueurs: joueurs.map((j) => ({ joueur_id: j })) })

describe('phrases prêtes', () => {
  it('changent selon qu’on a gagné, perdu ou regardé', () => {
    const r = { camps: [camp(1, 'a'), camp(2, 'b')] }
    expect(phrasesMatch(r, 'a')).toContain('Facile.')
    expect(phrasesMatch(r, 'b')).toContain('T’as eu de la chance.')
    expect(phrasesMatch(r, 'c')).toContain('On a tout vu.')
    expect(phrasesMatch({ camps: [camp(1, 'a'), { ...camp(2, 'b'), rang: 1 }] }, 'a')).toContain('T’as eu chaud.')
  })
  it('changent selon à qui est la marque', () => {
    expect(phrasesMarque({ joueur_id: 'a' }, 'a')).toContain('À qui le tour ?')
    expect(phrasesMarque({ joueur_id: 'a' }, 'b')).toContain('Respect.')
  })
})

describe('mesPhrases', () => {
  it('reprend les miennes, sans doublon ni phrase prête', () => {
    const mots = [['u', 'Encore raté'], ['v', 'Pas moi'], ['u', 'Facile.'], ['u', 'Allez !'], ['u', 'Encore raté'], ['u', 'Deux'], ['u', 'Une phrase bien trop longue']].map(([auteur, texte]) => ({ auteur, texte }))
    expect(mesPhrases(mots, 'u', ['Allez !'], 12)).toEqual(['Encore raté', 'Deux'])
  })
})
