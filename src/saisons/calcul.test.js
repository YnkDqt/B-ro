import { describe, expect, it } from 'vitest'
import { enCours, etatFin, parFin, saisonAConfirmer, saisonAProposer, saisonDuJeu } from './calcul.js'

const maintenant = new Date(2027, 0, 1)

describe('saisons', () => {
  it('reste en cours tant que le classement n’est pas noté, et reprend s’il est annulé', () => {
    expect(enCours({ annee_id: null, resultat: null })).toBe(true)
    expect(enCours({ annee_id: null, resultat: { statut: 'annule' } })).toBe(true)
    expect(enCours({ annee_id: null, resultat: { statut: 'en_attente' } })).toBe(false)
    expect(enCours({ annee_id: 'a', resultat: null })).toBe(false)
    expect(saisonDuJeu([{ id: 1, discipline_id: 'd', annee_id: 'a' }, { id: 2, discipline_id: 'd' }, { id: 3, discipline_id: 'x' }], 'd').id).toBe(2)
  })
  it('dit celle qui attend une confirmation, et range par date de fin', () => {
    expect(saisonAConfirmer([{ id: 1, discipline_id: 'd', resultat: { statut: 'confirme' } }, { id: 2, discipline_id: 'd', resultat: { statut: 'en_attente' } }], 'd').id).toBe(2)
    expect(parFin([{ fin: null }, { fin: '2027-12-31' }, { fin: '2027-05-31' }]).map((s) => s.fin)).toEqual(['2027-05-31', '2027-12-31', null])
  })
  it('propose la saison en cours, ou la suivante si elle est déjà notée', () => {
    expect(saisonAProposer([], true, maintenant)).toEqual({ nom: '26/27', fin: '2027-05-31' })
    expect(saisonAProposer(['26/27', '25/26'], true, maintenant)).toEqual({ nom: '27/28', fin: '2028-05-31' })
    expect(saisonAProposer([], false, maintenant)).toEqual({ nom: '2027', fin: '2027-12-31' })
    expect(saisonAProposer([], true, new Date(2027, 5, 15))).toEqual({ nom: '26/27', fin: '' })
  })
  it('dit quand elle finit', () => {
    expect(etatFin({ fin: '2027-05-31' }, maintenant)).toBe('Jusqu’au 31 mai')
    expect(etatFin({ fin: '2028-05-01' }, maintenant)).toBe('Jusqu’au 1er mai 2028')
    expect(etatFin({ fin: '2027-01-01' }, maintenant)).toBe('C’est fini ? Notez le classement')
    expect(etatFin({ fin: null }, maintenant)).toBe('En cours, sans date de fin')
  })
})
