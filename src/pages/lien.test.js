import { describe, expect, it } from 'vitest'
import { lireLien } from './lien.js'

const [g, i, c] = ['1', '2', '3'].map((n) => `${n}0000000-0000-4000-8000-000000000000`)

describe('lireLien', () => {
  it('ouvre la fiche, le jeu ou la nouvelle du journal', () => {
    expect(lireLien(`/?groupe=${g}&page=fiche&id=${i}&cible=${c}`)).toEqual({ groupeId: g, page: 'fiche', params: { id: i } })
    expect(lireLien(`/?groupe=${g}&page=jeu&id=${i}&cible=${c}`)).toEqual({ groupeId: g, page: 'jeu', params: { id: i, cible: c } })
    expect(lireLien(`/?groupe=${g}&page=journal&genre=match&id=${i}`)).toEqual({ groupeId: g, page: 'journal', params: { ouvrir: { genre: 'match', id: i } } })
  })
  it('mène le bouton Revanche au défi, ou à « Je vais le battre »', () => {
    expect(lireLien(`/?groupe=${g}&page=jeu&id=${i}&cible=${c}&revanche=1`)).toEqual({ groupeId: g, page: 'defi', params: { cible: c, quoi: i } })
    expect(lireLien(`/?groupe=${g}&page=fiche&id=${i}&cible=${c}&revanche=1`)).toEqual({ groupeId: g, page: 'fiche', params: { id: i, revanche: true } })
  })
  it('ignore le reste', () => {
    for (const x of [null, '', '/?notification', `/?groupe=${g}&page=compte&id=${i}`, `/?groupe=x&page=jeu&id=${i}`, `/?groupe=${g}&page=journal&genre=vie&id=${i}`, `/?groupe=${g}&page=jeu`]) expect(lireLien(x)).toBe(null)
  })
})
