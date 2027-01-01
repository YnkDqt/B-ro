import { describe, expect, it } from 'vitest'
import { motStatut, attendus, cotesDe, duelContre, ordreArrivee, phrasePour, revancheDe, rivalDe, titreDuel } from './phrases.js'

const camp = (numero, rang, score, js) => ({ numero, rang, score, camp_joueurs: js.map((joueur_id) => ({ joueur_id })) })
const nom = (id) => ({ m: 'toi', a: 'Alex', l: 'Léo', k: 'Karim' })[id]
const perdu = { camps: [camp(1, 1, 11, ['a']), camp(2, 2, 8, ['m'])] }

describe('phrases', () => {
  it('raconte du point de vue de la personne', () => {
    expect(phrasePour(perdu, 'm', nom)).toBe('tu as perdu 11 à 8 contre Alex')
    expect(phrasePour(perdu, 'a', (id) => (id === 'a' ? 'toi' : 'Ynk'))).toBe('tu as gagné 11 à 8 contre Ynk')
    expect(phrasePour({ camps: [camp(1, 1, null, ['m', 'l']), camp(2, 2, null, ['a', 'k'])] }, 'm', nom)).toBe('Léo et toi, vous avez gagné contre Alex et Karim')
    expect(phrasePour({ camps: [camp(1, 1, null, ['m']), camp(2, 1, null, ['a'])] }, 'm', nom)).toBe('vous avez fait égalité contre Alex')
    expect(phrasePour({ camps: [camp(1, 1, null, ['a']), camp(2, 2, null, ['m']), camp(3, 2, null, ['l'])] }, 'm', nom)).toBe('tu as fini 2e ex æquo sur 3')
  })
  it('met les gagnants à gauche', () => {
    expect(cotesDe({ camps: [camp(1, 2, 3, ['m']), camp(2, 1, 10, ['a'])] })).toEqual({ nul: false, a: { joueurs: ['a'], score: 10 }, b: { joueurs: ['m'], score: 3 } })
    expect(cotesDe({ camps: [camp(1, 1, null, ['m']), camp(2, 1, null, ['a']), camp(3, 3, null, ['l'])] })).toMatchObject({ nul: false, a: { joueurs: ['m', 'a'] }, b: { joueurs: ['l'] } })
    expect(cotesDe({ camps: [camp(1, 1, null, ['m']), camp(2, 1, null, ['a'])] })).toMatchObject({ nul: true, a: { joueurs: ['m'] }, b: { joueurs: ['a'] } })
  })
})

describe('confirmation et duels', () => {
  const joueurs = [{ id: 'm', user_id: 'u1', actif: true }, { id: 'a', user_id: 'u2', actif: true }, { id: 'l', user_id: null, actif: true }]
  it('attend un adversaire inscrit, jamais un coéquipier', () => {
    expect(attendus([['m'], ['a']], joueurs, 'm').map((j) => j.id)).toEqual(['a'])
    expect(attendus([['m', 'a'], ['l']], joueurs, 'm')).toEqual([])
    expect(attendus([['a'], ['l']], joueurs, 'm').map((j) => j.id)).toEqual(['a'])
  })
  const duels = [{ joueur_id: 'm', adversaire_id: 'a', gagnes: 1, perdus: 3, nb: 4, dernier: '1' }, { joueur_id: 'm', adversaire_id: 'l', gagnes: 4, perdus: 0, nb: 4, dernier: '2' }]
  it('donne l’ordre d’arrivée complet, ex æquo ensemble', () => {
    expect(ordreArrivee({ camps: [camp(1, 3, null, ['k']), camp(2, 1, null, ['m']), camp(3, 1, null, ['l'])] }, nom)).toBe('1. toi et Léo, 3. Karim')
    expect(ordreArrivee(perdu, nom)).toBeNull()
  })
  it('choisit le rival', () => {
    expect(rivalDe(duels, 'm', joueurs.slice(1)).id).toBe('l')
    expect(rivalDe([], 'm', joueurs.slice(1))).toBeNull()
  })
  it('prépare la revanche, le perdant devant', () => {
    const c = (rang, ...j) => ({ rang, joueurs: j })
    expect(revancheDe('d', [c(1, 'a'), c(2, 'm')])).toEqual({ page: 'match', params: { jeu: 'd', a: ['m'], b: ['a'] } })
    expect(revancheDe('d', [c(2, 'a'), c(1, 'm'), c(3, 'l')])).toEqual({ page: 'compter', params: { jeu: 'd', camps: [['a'], ['l'], ['m']] } })
  })
  it('titre le duel', () => {
    expect(titreDuel(duels[0], 'Alex')).toMatch('Alex mène de 2')
    expect(titreDuel(duelContre(duels, 'm', 'x'), 'Alex')).toBe('Tout reste à faire.')
  })
})

describe('motStatut', () => {
  it('dit qui demande à revoir, quand on le sait', () => {
    const groupe = { joueurs: [{ id: 'j1', user_id: 'u1', nom: 'Léa' }] }
    const mot = (par) => motStatut({ statut: 'conteste', conteste_par: par }, groupe, (id) => (id ? 'Léa' : 'Quelqu’un'))
    expect([mot('u1'), mot(null), mot('u9')]).toEqual(['à revoir selon Léa', 'à revoir', 'à revoir selon Quelqu’un'])
  })
})
