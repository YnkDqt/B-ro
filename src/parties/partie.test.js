import { describe, expect, it } from 'vitest'
import { aRenvoyer, enAvance, enPause, erreurDepart, nomsCamps, pointsAffiches } from './partie.js'

describe('partie', () => {
  it('affiche ce qui compte pour chaque jeu', () => {
    const camps = [['a'], ['b']]
    expect(pointsAffiches({ moteur: 'x01', options: { depart: 501 }, camps, coups: [{ p: 100 }] })).toEqual([401, 501])
    expect(pointsAffiches({ moteur: 'echanges', options: { cible: 2 }, camps, coups: [{ c: 0 }, { c: 0 }] })).toEqual([2, 0])
  })
  it('nomme les camps', () => {
    const groupe = { joueurs: [{ id: 'a', nom: 'Ynk' }, { id: 'b', nom: 'Léo' }, { id: 'c', nom: 'Karim' }] }
    expect(nomsCamps({ camps: [['a', 'b'], ['c']] }, groupe, 'a')).toEqual(['Toi et Léo', 'Karim'])
  })
  it('sait qui est en avance après une coupure', () => {
    expect(enAvance([{ p: 1 }, { p: 2 }], [{ p: 1 }])).toBe(true)
    expect(enAvance([{ p: 1 }], [{ p: 3 }])).toBe(false)
    expect(enAvance([{ p: 1 }], [{ p: 1 }, { p: 2 }])).toBe(false)
  })
  it('vérifie les joueurs au départ', () => {
    expect(erreurDepart({ camps: 'solo' }, [['a']])).toMatch('2 personnes')
    expect(erreurDepart({ camps: 'solo', min: 3, max: 5 }, [['a'], ['b']])).toMatch('de 3 à 5')
    expect(erreurDepart({ camps: 'deux' }, [['a'], []])).toMatch('chaque côté')
    expect(erreurDepart({ camps: 'deux' }, [['a'], ['b']])).toBeNull()
  })
})

it('met en pause une partie laissée une demi-heure, ou avec un mot dessus', () => {
  const le = new Date('2027-01-01T12:00:00Z')
  const p = (maj_le, notes_partie = []) => enPause({ maj_le, notes_partie, etat: { moteur: 'x01' } }, le)
  expect([p('2027-01-01T11:50:00Z'), p('2027-01-01T11:20:00Z'), p('2027-01-01T11:59:00Z', [{ id: 'n' }])]).toEqual([false, true, true])
})

it('renvoie les coups gardés sur le téléphone, sauf si la partie a continué ailleurs', () => {
  const gardee = { version: 2, etat: { coups: [1, 2, 3] } }
  const base = (version, coups, statut = 'en_cours') => ({ version, statut, etat: { coups } })
  expect(aRenvoyer(gardee, base(2, [1, 2]))).toBe(true)
  expect(aRenvoyer(gardee, base(2, [1, 2, 3, 4]))).toBe(true) // j'avais annulé un coup
  expect(aRenvoyer(gardee, base(3, [1, 2, 3]))).toBe(true) // la réponse s'était perdue
  expect(aRenvoyer(gardee, base(3, [1, 2, 9]))).toBe(false)
  expect(aRenvoyer(gardee, base(2, [1, 2], 'finie'))).toBe(false)
  expect(aRenvoyer(null, base(2, []))).toBe(false)
})
