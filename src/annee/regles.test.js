import { describe, expect, it } from 'vitest'
import { anneeActive, anneesOuvertes, aRappeler, avancement, courbeAnnuel, dansGroupe, erreurAnnuel, miens, phraseAnnuel, tenuAvec } from './regles.js'

const dix = (plus) => ({ id: 'o1', user_id: 'u1', annee: 2027, genre: 'marque', nom: '10 km', cible: 2700, unite: 'temps', sens: 'min', suffixe: null, depart: null, actuel: null, atteint_le: null, groupes: [], ...plus })
const courir = (plus) => ({ ...dix(), genre: 'total', nom: 'Courir', cible: 1000, unite: 'points', sens: 'max', suffixe: 'km', depart: 0, actuel: 0, ...plus })
const marathon = (plus) => courir({ nom: 'Finir un marathon', cible: 1, suffixe: null, ...plus })
const miAnnee = new Date(2027, 6, 2, 12)

describe('phrases et années', () => {
  it('dit l’objectif', () => {
    expect([dix(), courir(), marathon()].map(phraseAnnuel)).toEqual(['10 km en 45:00 ou moins', 'Courir : 1\u202f000\u00a0km', 'Finir un marathon'])
  })
  it('ouvre l’année suivante en décembre', () => {
    expect(anneesOuvertes(new Date(2026, 11, 31))).toEqual([2026, 2027])
    expect(anneesOuvertes(new Date(2027, 0, 1))).toEqual([2027])
    expect(anneeActive([], new Date(2026, 11, 31))).toBe(2027)
    expect(anneeActive([dix()], new Date(2027, 11, 5))).toBe(2027)
  })
  it('trie les miens et ceux du groupe', () => {
    const liste = [dix(), dix({ id: 'o2', user_id: 'u2', groupes: ['g'] }), dix({ id: 'o3', annee: 2026 })]
    expect(miens(liste, 'u1', 2027).map((o) => o.id)).toEqual(['o1'])
    expect(dansGroupe(liste, 'g', 2027).map((o) => o.id)).toEqual(['o2'])
  })
})

describe('avancement', () => {
  const lire = (o, quand = miAnnee) => avancement(o, quand)
  it('une marque va du départ à la cible', () => {
    expect(lire(dix())).toEqual({ part: 0, atteint: false, texte: 'Pas encore de marque' })
    expect(lire(dix({ depart: 2880 })).texte).toBe('Départ : 48:00, encore 3:00')
    expect(lire(dix({ depart: 2880, actuel: 2790 }))).toEqual({ part: 0.5, atteint: false, texte: '46:30 cette année, encore 1:30' })
    expect(lire(dix({ depart: 2880, actuel: 2940 })).part).toBe(0)
    expect(lire(dix({ depart: 2600 })).texte).toBe('Déjà fait avant : 43:20. À refaire')
    expect(lire(dix({ depart: 2880, actuel: 2690, atteint_le: '2027-03-12T12:00:00' }), miAnnee)).toEqual({ part: 1, atteint: true, texte: 'Tenu le 12 mars : 44:50' })
  })
  it('un total se compare au rythme de l’année', () => {
    expect(lire(courir({ actuel: 600 })).texte).toMatch(/600 sur 1.000.km, en avance de 100.km/)
    expect(lire(courir({ actuel: 400 })).texte).toMatch(/100.km de retard/)
    expect(lire(courir({ actuel: 503 })).texte).toMatch(/pile dans le rythme/)
    expect(lire(courir(), new Date(2026, 11, 31)).texte).toMatch(/^0 sur 1.000.km$/)
  })
  it('se termine avec l’année', () => {
    const apres = new Date(2028, 0, 2)
    expect(lire(courir({ actuel: 400 }), apres).texte).toMatch(/année terminée/)
    expect(lire(dix({ depart: 2880, actuel: 2790 }), apres).texte).toBe('46:30 cette année, manqué de 1:30')
    expect([lire(marathon()).texte, lire(marathon(), apres).texte]).toEqual(['À faire', 'Pas fait'])
  })
})

describe('erreurAnnuel et tenuAvec', () => {
  it('refuse ce qui est vide, déjà fait ou en double', () => {
    expect(erreurAnnuel(dix({ nom: '' }), undefined, [])).toMatch('Choisis')
    expect(erreurAnnuel(dix({ cible: null }), undefined, [])).toMatch('marque')
    expect(erreurAnnuel(dix(), 2700, [])).toMatch('aussi bien')
    expect(erreurAnnuel(dix(), 2880, [dix({ nom: '10 KM' })])).toMatch('déjà cet objectif')
    expect(erreurAnnuel(dix(), 2880, [])).toBeNull()
  })
  it('reconnaît l’objectif qu’une marque fait tenir', () => {
    const record = { nom: '10 km', unite: 'temps', sens: 'min', suffixe: null }
    const avec = (valeur, jour = '2027-03-12') => tenuAvec({ annuels: [dix()], userId: 'u1', record, valeur, jour })?.id
    expect([avec(2700), avec(2701), avec(2600, '2026-12-31')]).toEqual(['o1', undefined, undefined])
  })
})

describe('courbe et rappel', () => {
  const total = { id: 't', genre: 'total', annee: 2026, cible: 100, depart: null, cree_le: '2026-01-10' }
  it('compare un total au rythme de l’année, une marque à sa cible', () => {
    const c = courbeAnnuel(total, [{ le: '2026-03-01', valeur: '30' }])
    expect([c.points.map((p) => p.y), c.repere.points.map((p) => p.y)]).toEqual([[0, 30], [0, 100]])
    const marque = { genre: 'marque', annee: 2026, cible: 2700, depart: '2880' }
    expect(courbeAnnuel(marque, [{ le: '2026-03-01', valeur: 2800 }], new Date(2026, 5, 1)).points.map((p) => p.y)).toEqual([2880, 2800])
    expect(courbeAnnuel({ ...marque, depart: null }, [{ le: '2026-03-01', valeur: 2800 }])).toBeNull()
    expect(courbeAnnuel(total, [])).toBeNull()
  })
  it('rappelle un total laissé un mois', () => {
    const le = (jour, avancees = [], o = total) => aRappeler([o], avancees, new Date(jour))?.id
    expect(le('2026-02-05')).toBeUndefined()
    expect(le('2026-02-15')).toBe('t')
    expect(le('2026-02-15', [{ objectif_id: 't', le: '2026-02-01' }])).toBeUndefined()
    expect(le('2026-06-01', [], { ...total, atteint_le: 'x' })).toBeUndefined()
    expect(le('2027-06-01')).toBeUndefined()
  })
})
