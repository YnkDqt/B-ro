import { describe, expect, it } from 'vitest'
import { aFaire, peutApporter, peutReprendre } from './accueil.js'

const joueurs = [{ id: 'm', user_id: 'u1', actif: true }, { id: 'a', user_id: 'u2', actif: true }, { id: 'l', user_id: null, invite: true, actif: true }]
const match = (id, statut, joue_le) => ({ id, statut, saisi_par: 'u2', joue_le, camps: [['a', 1], ['m', 2]].map(([joueur_id, numero]) => ({ numero, camp_joueurs: [{ joueur_id }] })) })
const vide = { resultats: [], performances: [], defis: [], paris: [], mises: [], objectifs: [], elo: [] }
const pari = (id, plus) => ({ id, statut: 'ouvert', ferme_le: '2027-01-01', ...plus })

describe('accueil', () => {
  const donnees = {
    ...vide,
    resultats: [match('r1', 'en_attente', '3'), match('r2', 'confirme', '1')],
    performances: [{ id: 'p1', joueur_id: 'a', saisi_par: 'u2', statut: 'confirme', saisi_le: '2' }],
    defis: [{ id: 'd1', etat: 'en_cours', auteur_id: 'm', cible_id: 'l' }, { id: 'd2', etat: 'en_cours', auteur_id: 'a', cible_id: 'l' }, { id: 'd3', etat: 'reussi', auteur_id: 'm', cible_id: 'a' }],
    paris: [pari('x1'), pari('x2'), pari('x3', { ferme_le: '2026-01-01' }), pari('x4', { statut: 'a_confirmer', resolu_par: 'u1' }), pari('x5', { entre: ['a', 'b'] })],
    mises: [{ pari_id: 'x2', joueur_id: 'm', choix: 1 }, { pari_id: 'x3', joueur_id: 'm', choix: 1 }],
    objectifs: [{ id: 'o1', accepte_le: null, propose_par: 'u2' }, { id: 'o2', accepte_le: 'x', propose_par: 'u2' }],
  }
  const attente = aFaire({ groupe: { joueurs }, donnees, userId: 'u1', moiId: 'm', maintenant: new Date('2026-12-30') })
  const ids = (cle) => attente[cle].map((x) => x.id)
  it('réunit ce qui m’attend', () => {
    expect([ids('resultats'), ids('performances'), ids('defis'), ids('paris'), ids('objectifs')]).toEqual([['r1'], [], ['d1'], ['x1', 'x3'], ['o1']])
  })
  it('rend à son auteur ce qui est contesté', () => {
    const d = { ...vide, resultats: [match('r3', 'conteste', '3')] }
    const pour = (userId, moiId) => aFaire({ groupe: { joueurs }, donnees: d, userId, moiId }).aRevoir.map((x) => x.id)
    expect([pour('u2', 'a'), pour('u1', 'm')]).toEqual([['r3'], []])
    const marque = { id: 'p1', statut: 'conteste', saisi_par: 'u2', joueur_id: 'a', saisi_le: '2026-12-01' }
    const le = (jour) => aFaire({ groupe: { joueurs }, donnees: { ...vide, performances: [marque] }, userId: 'u2', moiId: 'a', maintenant: new Date(jour) }).aRevoir.length
    expect([le('2026-12-05'), le('2026-12-10')]).toEqual([1, 0])
    marque.perso = true
    expect(le('2026-12-05')).toBe(0)
  })
  it('propose « c’est moi » à un nouveau seulement', () => {
    const groupe = { role: 'membre', joueurs }
    expect(peutReprendre({ groupe, donnees: vide, moiId: 'm' })).toBe(true)
    expect(peutReprendre({ groupe, donnees, moiId: 'm' })).toBe(false)
    expect(peutReprendre({ groupe: { ...groupe, role: 'proprietaire' }, donnees: vide, moiId: 'm' })).toBe(false)
    expect(peutReprendre({ groupe: { ...groupe, joueurs: [{ ...joueurs[0], nom_avant: 'Tom' }, ...joueurs.slice(1)] }, donnees: vide, moiId: 'm' })).toBe(false)
  })
})

describe('peutApporter', () => {
  const maintenant = new Date('2026-12-30')
  const demande = (groupe, plus = {}) => peutApporter({ groupe: { joueurs: joueurs.slice(0, 2), membres: [{ user_id: 'u1', rejoint_le: '2026-12-29' }], ...groupe }, donnees: { ...vide, ...plus }, userId: 'u1', moiId: 'm', maintenant })
  it('dans un groupe rejoint depuis peu, sans marque à moi', () => {
    expect(demande({})).toBe(true)
    expect(demande({ membres: [{ user_id: 'u1', rejoint_le: '2026-11-01' }] })).toBe(false)
    expect(demande({}, { performances: [{ joueur_id: 'm' }] })).toBe(false)
  })
  it('pas dans une nouvelle édition, ni avant de dire si je suis dans la liste', () => {
    expect(demande({ suite_de: 'g0' })).toBe(false)
    expect(demande({ joueurs })).toBe(false)
  })
})
