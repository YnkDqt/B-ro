import { describe, expect, it } from 'vitest'
import { carteAnnee, carteBilan, carteClassement, carteMarque, carteMatch, enLignes, tailleQuiTient } from './cartes.js'

const groupe = { joueurs: [{ id: 'm', nom: 'Ynk', couleur: 'jaune' }, { id: 'l', nom: 'Léo', couleur: 'bleu' }, { id: 'k', nom: 'Karim', couleur: 'rose' }], disciplines: [{ id: 'd', nom: 'Monopoly' }] }
const match = (...camps) => ({ discipline_id: 'd', joue_le: '2026-12-31T20:00:00', camps: camps.map(([id, rang, score = null], i) => ({ numero: i + 1, rang, score, camp_joueurs: [{ joueur_id: id }] })) })

describe('image à partager', () => {
  it('raconte un match avec les vrais noms', () => {
    expect(carteMatch({ resultat: match(['m', 1, 10], ['l', 2, 7]), groupe, titre: null })).toMatchObject({ sur: 'Monopoly', gros: '10/7', titre: 'Ynk', couleurs: ['jaune'], photo: null })
    const c = carteMatch({ resultat: match(['m', 1], ['l', 1], ['k', 3]), groupe, titre: { joueurs: ['m', 'l'] } })
    expect(c).toMatchObject({ gros: 'Co-champions du monde', titre: 'Ynk et Léo', couleurs: ['jaune', 'bleu'] })
    expect(c.lignes[0]).toBe('1. Ynk et Léo, 3. Karim')
  })
  it('raconte une marque', () => {
    expect(carteMarque({ perf: { joueur_id: 'l', valeur: 1335, realise_le: '2026-12-31T20:00:00' }, record: { nom: '5 km', unite: 'temps' }, groupe, estRecord: true })).toMatchObject({ sur: '5 km', gros: '22:15', titre: 'Record de Léo' })
  })
  it('raconte la fin d’une saison ou d’une olympiade', () => {
    const places = [{ joueurs: ['l'], rang: 2, texte: '12 points' }, { joueurs: ['m'], rang: 1, texte: '30 points' }, { joueurs: ['k'], rang: 3, texte: '8 points' }]
    expect(carteClassement({ sur: 'Olympiades', titre: 'La mer', places, notes: ['Du 5 au 7 février'], groupe })).toMatchObject({
      gros: 'Ynk', couleurs: ['jaune'], lignes: ['Du 5 au 7 février', '1. Ynk, 30 points', '2. Léo, 12 points', '3. Karim, 8 points'],
    })
    expect(carteClassement({ sur: 'Poker', titre: 'Champion 2026', places: [{ joueurs: ['m'], rang: 1 }, { joueurs: ['l'], rang: null }], groupe }).lignes).toEqual([])
    expect(carteAnnee({ nom: 'Poker' }, { nom: '2026', places: [{ joueur: 'm', rang: 1 }, { joueur: 'k', rang: 1 }, { joueur: 'l', rang: 3 }] }, groupe)).toMatchObject({ gros: 'Ynk et Karim', titre: 'Champion 2026', lignes: ['1. Ynk et Karim', '3. Léo'] })
  })
  it('raconte l’année du groupe', () => {
    expect(carteBilan({ groupe: { ...groupe, nom: 'Vacances' }, annee: 2026, prix: [['Le classement 2026', ['l'], 'En tête à la fin'], ['Le plus de victoires', ['m', 'k'], '9 victoires']] })).toMatchObject({
      sur: 'Vacances', gros: 'Léo', lignes: ['Le classement 2026 : Léo, en tête à la fin', 'Le plus de victoires : Ynk et Karim, 9 victoires'],
    })
  })
  it('fait tenir les textes', () => {
    const mesurer = (t, taille) => t.length * taille
    expect(tailleQuiTient('abcd', { max: 100, min: 20, largeur: 200, mesurer })).toBe(48)
    expect(enLignes('un deux trois', 8, (t) => t.length)).toEqual(['un deux', 'trois'])
  })
})
