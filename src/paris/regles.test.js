import { describe, expect, it } from 'vitest'
import { defisAMontrer, droitsDefi, droitsPari, echeance, etatPari, finChoisie, gagesDus, libelleDefi, monChoix, nettoyerOptions, pageNoter, peutHonorer, phraseLongue, repartition, titreDefi } from './regles.js'

const maintenant = new Date('2026-12-05T12:00:00')
const pari = { id: 'p', options: ['Oui', 'Non'], statut: 'ouvert', ferme_le: '2026-12-06T12:00:00', verdict_le: '2026-12-06T12:00:00', cree_par: 'u1', resolu_par: null }

describe('paris', () => {
  it('passe à « clos » une fois l’échéance passée', () => {
    expect(etatPari(pari, maintenant)).toBe('ouvert')
    expect(etatPari({ ...pari, ferme_le: '2026-12-05T11:00:00', verdict_le: '2026-12-05T11:00:00' }, maintenant)).toBe('clos')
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
  it('scelle les réponses d’un pari long, qu’on peut trancher avant la date', () => {
    const long = { ...pari, ferme_le: '2026-12-01T12:00:00', verdict_le: '2036-12-01T12:00:00' }
    expect(etatPari(long, maintenant)).toBe('scelle')
    expect(droitsPari(long, 'u2', maintenant)).toMatchObject({ peutMiser: false, peutProposer: true })
    expect(echeance('dix', maintenant).getFullYear()).toBe(2036)
    expect([finChoisie('2026-12-04', maintenant), finChoisie('', maintenant), finChoisie('2090-01-01', maintenant)]).toEqual([null, null, null])
    expect(finChoisie('2031-07-14', maintenant).getFullYear()).toBe(2031)
  })
  it('annonce les rappels selon la durée', () => {
    expect(phraseLongue(echeance('mois', maintenant), maintenant)).toBe(null)
    expect(phraseLongue(finChoisie('2027-01-20', maintenant), maintenant)).toContain('Un rappel une semaine avant')
    expect(phraseLongue(echeance('an', maintenant), maintenant)).toContain('chaque mois')
    expect(phraseLongue(echeance('dix', maintenant), maintenant)).toContain('chaque année')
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
  it('réunit un défi lancé à toute la bande', () => {
    const bande = (id, cible_id) => ({ id, auteur_id: 'a', cible_id, cree_le: '1' })
    const defis = [bande('1', 'c'), bande('2', 'd'), { id: '3', auteur_id: 'c', cible_id: 'a', cree_le: '2' }]
    const vus = (moi) => defisAMontrer(defis, moi).map(({ defi: d, lot }) => [d.id, lot?.length])
    expect(vus('a')).toEqual([['1', 2], ['3', undefined]])
    expect(vus('d')).toEqual([['2', undefined], ['3', undefined]])
  })
  it('envoie noter un match ou une marque', () => {
    expect(pageNoter(defi, { id: 'd' })).toEqual(['match', { a: ['a'], b: ['c'], jeu: 'd' }])
    expect(pageNoter(defi, { id: 'd', unite: 'temps' })[0]).toBe('marque')
  })
  it('trie les gages dus et protège le débiteur', () => {
    const gages = [{ joueur_id: 'c', honore: false }, { joueur_id: 'a', honore: false }, { joueur_id: 'a', honore: true }]
    expect(gagesDus(gages, 'a').map((g) => g.joueur_id)).toEqual(['a', 'c'])
    expect(peutHonorer(gages[0], 'c')).toBe(false)
    expect(peutHonorer(gages[0], 'a')).toBe(true)
  })
})
