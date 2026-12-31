import { describe, expect, it } from 'vitest'
import { bonusGagne, droitsObjectif, phraseObjectif, progressionObjectif } from './regles.js'

const course = { id: 'd', nom: '10 km', unite: 'temps', sens: 'min' }
const o = (id, seuil, points, accepte_le = 'x') => ({ id, discipline_id: 'd', seuil, points, accepte_le, propose_par: 'u1' })
const objectifs = [o('1', 3300, 10), o('2', 3000, 30), o('3', 2700, 60, null)]
const calcul = (valeur, atteints = []) => bonusGagne({ objectifs, atteints, discipline: course, joueurId: 'j', valeur })

describe('objectifs', () => {
  it('se lit en une phrase', () => {
    expect(phraseObjectif(objectifs[1], course)).toBe('10 km en 50:00 ou moins')
    expect(phraseObjectif({ seuil: 60 }, { nom: 'Pompes', unite: 'points', sens: 'max' })).toBe('Pompes : 60 ou plus')
  })
  it('donne le meilleur palier accepté, une seule fois', () => {
    expect(calcul(3100)).toBe(10)
    expect(calcul(3000)).toBe(30)
    expect(calcul(2000)).toBe(30)
    expect(calcul(3400)).toBe(0)
    expect(calcul(2900, [{ objectif_id: '1', joueur_id: 'j', points: 10 }])).toBe(20)
    expect(calcul(2900, [{ objectif_id: '2', joueur_id: 'j', points: 30 }])).toBe(0)
  })
  it('montre qui s’approche, meilleure marque de chacun', () => {
    const marques = [['a', 3750], ['a', 3333], ['b', 2900], ['c', 6000]].map(([joueur_id, valeur]) => ({ joueur_id, valeur: String(valeur), discipline_id: 'd' }))
    const r = progressionObjectif(objectifs[1], course, [...marques, { joueur_id: 'z', valeur: 1, discipline_id: 'x' }], [{ objectif_id: '2', joueur_id: 'b' }])
    expect(r.map((p) => [p.joueurId, Math.round(p.part * 100), p.reussi])).toEqual([['b', 100, true], ['a', 90, false], ['c', 50, false]])
    expect(progressionObjectif({ id: '9', seuil: 60 }, { id: 'd', sens: 'max' }, [{ joueur_id: 'a', valeur: 0, discipline_id: 'd' }], [])[0].part).toBe(0)
  })
  it('un autre membre accepte', () => {
    expect(droitsObjectif(objectifs[2], 'u1', false)).toEqual({ peutAccepter: false, peutRetirer: true })
    expect(droitsObjectif(objectifs[2], 'u2', false)).toEqual({ peutAccepter: true, peutRetirer: true })
    expect(droitsObjectif(objectifs[0], 'u2', false)).toEqual({ peutAccepter: false, peutRetirer: false })
  })
})
