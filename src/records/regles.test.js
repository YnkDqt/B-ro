import { describe, expect, it } from 'vitest'
import { droitsSurPerf, recordActuel, recordsParJoueur } from './regles.js'

const joueurs = [{ id: 'j1', user_id: 'u1' }, { id: 'j2', user_id: 'u2' }]
const perf = (o = {}) => ({ id: 'p', joueur_id: 'j1', saisi_par: 'u1', statut: 'en_attente', preuve_chemin: null, preuve_par: null, ...o })

describe('droitsSurPerf', () => {
  it('ni l’auteur ni le joueur ne confirment', () => {
    expect(droitsSurPerf(perf(), joueurs, 'u1').peutConfirmer).toBe(false)
    expect(droitsSurPerf(perf({ saisi_par: 'u2' }), joueurs, 'u1').peutConfirmer).toBe(false)
    expect(droitsSurPerf(perf(), joueurs, 'u2').peutConfirmer).toBe(true)
  })
  it('la date : l’auteur ou le joueur', () => {
    expect(['u1', 'u2', 'u3'].map((u) => droitsSurPerf(perf({ saisi_par: 'u2', statut: 'confirme' }), joueurs, u).peutDater)).toEqual([true, true, false])
  })
  it('garder pour soi : le joueur, quand c’est refusé, une seule fois', () => {
    const garde = (o, u = 'u1') => droitsSurPerf(perf({ statut: 'conteste', ...o }), joueurs, u).peutGarder
    expect([garde(), garde({}, 'u2'), garde({ statut: 'confirme' }), garde({ perso: true })]).toEqual([true, false, false, false])
  })
  it('preuve : ajout par l’auteur ou le joueur, retrait par celui qui l’a envoyée', () => {
    expect(droitsSurPerf(perf({ saisi_par: 'u2' }), joueurs, 'u1').peutAjouterPreuve).toBe(true)
    expect(droitsSurPerf(perf(), joueurs, 'u2').peutAjouterPreuve).toBe(false)
    expect(droitsSurPerf(perf({ preuve_chemin: 'g/x.jpg', preuve_par: 'u2' }), joueurs, 'u2').peutRetirerPreuve).toBe(true)
    expect(droitsSurPerf(perf({ preuve_chemin: 'g/x.jpg', preuve_par: 'u2' }), joueurs, 'u1').peutRetirerPreuve).toBe(false)
  })
})

describe('historique', () => {
  const h = [
    { id: 'a', discipline_id: 'd', joueur_id: 'j1', nom: 'A', saisi_le: '2026-01-01', en_cours: false },
    { id: 'b', discipline_id: 'd', joueur_id: 'j2', nom: 'B', saisi_le: '2026-02-01', en_cours: true },
    { id: 'c', discipline_id: 'e', joueur_id: 'j2', nom: 'B', saisi_le: '2026-03-01', en_cours: true },
  ]
  it('record en cours', () => {
    expect(recordActuel(h, 'd').id).toBe('b')
    expect(recordActuel(h, 'z')).toBeNull()
  })
  it('records détenus', () => {
    expect(recordsParJoueur(h)).toEqual([{ joueur_id: 'j2', nom: 'B', nb: 2 }])
  })
})
