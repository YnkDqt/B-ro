import { describe, expect, it } from 'vitest'
import { ENTREES, avecCadre, pageValide, totalActions, transition } from './navigation.js'

describe('navigation', () => {
  it('5 entrées, « Ajouter » au centre', () => {
    expect(ENTREES).toHaveLength(5)
    expect(ENTREES[2].id).toBe('ajouter')
  })
  it('replie une page inconnue sur l’accueil', () => {
    expect(pageValide('profil')).toBe('profil')
    expect(pageValide('nimporte')).toBe('accueil')
  })
  it('les saisies prennent tout l’écran', () => {
    expect(avecCadre('match')).toBe(false)
    expect(avecCadre('fiche')).toBe(true)
  })
  it('une partie se compte en plein écran, et le retour mène à l’accueil', () => {
    expect(avecCadre('partie')).toBe(false)
    expect(transition(3, 'partie')).toEqual({ reculer: 3, empiler: true })
    expect(avecCadre('reglages')).toBe(true)
  })
  it('compte ce qui attend', () => {
    expect(totalActions(null)).toBe(0)
    expect(totalActions({ resultats: 2, defis: 1, objectifs: 1 })).toBe(4)
  })
  it('le bouton retour remonte d’une page, un onglet repart de l’accueil', () => {
    expect(transition(3, 'accueil')).toEqual({ reculer: 3, empiler: false })
    expect(transition(0, 'records')).toEqual({ reculer: 0, empiler: true })
    expect(transition(2, 'classement')).toEqual({ reculer: 2, empiler: true })
    expect(transition(2, 'bravo')).toEqual({ reculer: 2, empiler: true })
    expect(transition(1, 'fiche')).toEqual({ reculer: 0, empiler: true })
    expect(transition(1, 'ajouter')).toEqual({ reculer: 0, empiler: true })
  })
})
