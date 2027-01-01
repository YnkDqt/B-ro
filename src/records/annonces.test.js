import { describe, expect, it } from 'vitest'
import { annoncesEnCours, phraseAnnonce, resteJours } from './annonces.js'

const nom = (id) => ({ m: 'toi', l: 'Léo', k: 'Karim' })[id]
const a = { id: '1', discipline_id: 'd', joueur_id: 'k', tenant_id: 'm', valeur: 222, limite: '2027-01-08T10:00:00', etat: 'en_cours' }
const record = { nom: '1 km', unite: 'temps' }

describe('« Je vais le battre »', () => {
  it('compte les jours qui restent', () => {
    expect(resteJours(a.limite, new Date('2027-01-02T09:00:00'))).toBe('encore 6 jours')
    expect(resteJours(a.limite, new Date('2027-01-07T23:00:00'))).toBe('encore 1 jour')
    expect(resteJours(a.limite, new Date('2027-01-08T09:00:00'))).toBe('dernier jour')
    expect(resteJours(a.limite, new Date('2027-01-08T11:00:00'))).toBe('en attente d’un pote')
  })
  it('raconte l’annonce et sa fin', () => {
    const p = (x, quoi) => phraseAnnonce({ ...a, ...x }, { record, nom, moiId: 'm', quoi })
    expect(p({})).toEqual({ titre: 'Karim va te battre', texte: '1 km : il faut faire mieux que 3:42' })
    expect(p({ tenant_id: 'l' }).titre).toBe('Karim va battre Léo')
    expect(p({ joueur_id: 'm', tenant_id: null }).titre).toBe('Tu vas battre le record')
    expect(p({}, 'tenue').titre).toBe('Karim l’avait dit, et l’a fait')
    expect(p({}, 'ratee').texte).toBe('1 km : 3:42 tient toujours')
  })
  it('garde celles en cours, la plus pressée d’abord', () => {
    expect(annoncesEnCours([{ ...a, id: '2', limite: '2027-02-01' }, a, { ...a, id: '3', etat: 'tenue' }, { ...a, id: '4', discipline_id: 'x' }], 'd').map((x) => x.id)).toEqual(['1', '2'])
  })
})
