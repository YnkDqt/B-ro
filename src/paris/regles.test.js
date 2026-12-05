import { describe, expect, it } from 'vitest'
import { droitsDefi, droitsPari, echeance, etatPari, gagesDus, libelleDefi, monChoix, nettoyerOptions, peutHonorer, repartition, titreDefi } from './regles.js'

const maintenant = new Date('2026-12-05T12:00:00')
const pari = { id: 'p', options: ['Oui', 'Non'], statut: 'ouvert', ferme_le: '2026-12-06T12:00:00', cree_par: 'u1', resolu_par: null }

describe('paris', () => {
  it('passe à « clos » une fois l’échéance passée', () => {
    expect(etatPari(pari, maintenant)).toBe('ouvert')
    expect(etatPari({ ...pari, ferme_le: '2026-12-05T11:00:00' }, maintenant)).toBe('clos')
    expect(etatPari({ ...pari, statut: 'resolu' }, maintenant)).toBe('resolu')
  })
  it('donne les droits', () => {
    expect(droitsPari(pari, 'u2', maintenant)).toEqual({ peutMiser: true, peutProposer: true, peutConfirmer: false, peutAnnuler: false })
    const propose = { ...pari, statut: 'a_confirmer', gagnante: 1, resolu_par: 'u1' }
    expect(droitsPari(propose, 'u1', maintenant).peutConfirmer).toBe(false)
    expect(droitsPari(propose, 'u2', maintenant).peutConfirmer).toBe(true)
    expect(droitsPari(propose, 'u1', maintenant).peutAnnuler).toBe(true)
    expect(droitsPari({ ...pari, ferme_le: '2026-12-01' }, 'u2', maintenant).peutMiser).toBe(false)
  })
  it('répartit les choix', () => {
    const mises = [{ pari_id: 'p', joueur_id: 'a', choix: 1 }, { pari_id: 'p', joueur_id: 'b', choix: 1 }, { pari_id: 'x', joueur_id: 'a', choix: 2 }]
    expect(repartition(pari, mises).map((o) => o.joueurs.length)).toEqual([2, 0])
    expect(monChoix(pari, mises, 'a')).toBe(1)
    expect(monChoix(pari, mises, 'c')).toBeNull()
  })
  it('nettoie les réponses', () => {
    expect(nettoyerOptions([' Pierre ', 'pierre', '', 'Marie'])).toEqual(['Pierre', 'Marie'])
  })
  it('fixe l’échéance à 23 h 59', () => {
    const e = echeance('semaine', maintenant)
    expect([e.getDate(), e.getHours(), e.getMinutes()]).toEqual([12, 23, 59])
  })
})

describe('défis et gages', () => {
  const nom = (id) => ({ a: 'Pierre', c: 'Marie' })[id]
  const defi = { auteur_id: 'a', cible_id: 'c', etat: 'propose' }
  it('libelle selon le point de vue', () => {
    expect(libelleDefi(defi, 'c', nom)).toBe('À toi de répondre')
    expect(libelleDefi(defi, 'a', nom)).toBe('En attente de Marie')
    expect(libelleDefi({ ...defi, etat: 'rate' }, 'x', nom)).toBe('Raté : Pierre l’emporte')
    expect(libelleDefi({ ...defi, etat: 'rate' }, 'a', nom)).toBe('Raté par Marie : tu gagnes')
    expect(libelleDefi({ ...defi, etat: 'reussi' }, 'c', nom)).toBe('Réussi : tu gagnes')
    expect([titreDefi(defi, 'a', nom), titreDefi(defi, 'c', nom), titreDefi(defi, 'x', nom)]).toEqual(['Tu défies Marie', 'Pierre te défie', 'Pierre défie Marie'])
  })
  it('donne les droits', () => {
    expect(droitsDefi(defi, 'c')).toEqual({ peutRepondre: true, peutAnnuler: false })
    expect(droitsDefi({ ...defi, etat: 'en_cours' }, 'a')).toEqual({ peutRepondre: false, peutAnnuler: true })
    expect(droitsDefi({ ...defi, etat: 'reussi' }, 'a').peutAnnuler).toBe(false)
  })
  it('trie les gages dus et protège le débiteur', () => {
    const gages = [{ joueur_id: 'c', honore: false }, { joueur_id: 'a', honore: false }, { joueur_id: 'a', honore: true }]
    expect(gagesDus(gages, 'a').map((g) => g.joueur_id)).toEqual(['a', 'c'])
    expect(peutHonorer(gages[0], 'c')).toBe(false)
    expect(peutHonorer(gages[0], 'a')).toBe(true)
  })
})
