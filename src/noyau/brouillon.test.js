import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { brouillonDe, garderPartie, partieGardee, ranger, relire, retirer, saisieOuverte, toutOublier, trouver } from './brouillon.js'

const lieu = { groupeId: 'g', page: 'match', params: {} }

beforeEach(() => {
  const faux = {}
  Object.defineProperties(faux, {
    getItem: { value: (c) => faux[c] ?? null }, setItem: { value: (c, v) => { faux[c] = v } }, removeItem: { value: (c) => { delete faux[c] } },
  })
  vi.stubGlobal('localStorage', faux)
})
afterEach(() => vi.unstubAllGlobals())

it('relit les saisies du compte pendant un jour', () => {
  const texte = JSON.stringify([{ ...lieu, qui: 'u', quand: 1000 }, { ...lieu, qui: 'autre', quand: 1000 }])
  expect(relire(texte, 'u', 2000)).toHaveLength(1)
  expect(relire(texte, 'u', 1000 + 25 * 3600000)).toEqual([])
  expect(relire('cassé', 'u')).toEqual([])
  expect(relire(null, 'u')).toEqual([])
})

it('ne confond pas deux saisies', () => {
  const a = { ...lieu, champs: { a: 1 } }
  const b = { ...lieu, params: { jeu: 'x' }, champs: { b: 1 } }
  const liste = ranger(ranger([], a), b)
  expect(trouver(liste, lieu)).toBe(a)
  expect(ranger(liste, { ...a, champs: { a: 2 } })).toHaveLength(2)
  expect(retirer(liste, lieu)).toEqual([b])
})

it('garde, rouvre, referme et oublie', () => {
  const un = brouillonDe('u', lieu)
  expect(un.repris).toBe(false)
  un.garder('score', '11')
  expect(saisieOuverte('u')).toMatchObject({ page: 'match', champs: { score: '11' } })
  const deux = brouillonDe('u', lieu)
  expect([deux.repris, deux.a('score'), deux.lire('score'), deux.a('jour')]).toEqual([true, true, '11', false])
  deux.montrer(false)
  expect(saisieOuverte('u')).toBe(null)
  expect(brouillonDe('u', lieu).repris).toBe(true)
  expect(brouillonDe('autre', lieu).repris).toBe(false)
  deux.garder('score', null)
  expect(brouillonDe('u', lieu).repris).toBe(false)
  deux.garder('score', '12')
  deux.oublier()
  expect(brouillonDe('u', lieu).repris).toBe(false)
})

it('efface tout à la déconnexion, sauf le reste', () => {
  brouillonDe('u', lieu).garder('score', '11')
  garderPartie('p', { version: 3, etat: { coups: [1] } })
  localStorage.setItem('bro-theme', 'clair')
  expect(partieGardee('p')).toEqual({ version: 3, etat: { coups: [1] } })
  toutOublier()
  expect(partieGardee('p')).toBe(null)
  expect(Object.keys(localStorage)).toEqual(['bro-theme'])
})
