import { describe, expect, it } from 'vitest'
import { carteMarque, carteMatch, enLignes, tailleQuiTient } from './cartes.js'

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
  it('fait tenir les textes', () => {
    const mesurer = (t, taille) => t.length * taille
    expect(tailleQuiTient('abcd', { max: 100, min: 20, largeur: 200, mesurer })).toBe(48)
    expect(enLignes('un deux trois', 8, (t) => t.length)).toEqual(['un deux', 'trois'])
  })
})
