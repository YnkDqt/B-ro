import { describe, expect, it } from 'vitest'
import { derouler, nomCible, recordBattu, statistiques } from './regles.js'

const T20 = { d: [20, 3] }
const fois = (n, x) => Array.from({ length: n }, () => x)

describe('derouler', () => {
  it('501 en neuf fléchettes, meilleure volée 180', () => {
    const s = derouler('501', [...fois(7, T20), { d: [19, 3] }, { d: [12, 2] }])
    expect([s.fini, s.fleches, s.volee]).toEqual([true, 9, 180])
  })
  it('une volée annulée ne compte pas comme meilleure volée', () => {
    const s = derouler('301', [T20, T20, T20, T20, T20])
    expect([s.volee, s.etat.camps[0].reste]).toEqual([180, 121])
  })
  it('le cadran avance à chaque cible touchée, et finit sur le bull', () => {
    expect(derouler('horloge', [{ n: 1 }, { n: 0 }, { n: 1 }])).toMatchObject({ fleches: 3, touches: 2, cible: 3, fini: false })
    expect(derouler('horloge', fois(21, { n: 1 }))).toMatchObject({ fleches: 21, fini: true })
    expect([nomCible(20), nomCible(21)]).toEqual(['20', 'Bull'])
  })
  it('trois fléchettes par double', () => {
    expect(derouler('doubles', fois(21, { n: 1 }))).toMatchObject({ fleches: 63, touches: 21, fini: true })
  })
})

describe('statistiques', () => {
  const s = (genre, fleches, touches = 0, volee = null) => ({ genre, fleches, touches, volee, fini_le: '2027-01-02T10:00:00Z' })
  it('meilleur, moyenne par volée et meilleure volée', () => {
    expect(statistiques([s('501', 30, 0, 140), s('501', 20, 0, 100), s('301', 9)], '501')).toMatchObject({ nb: 2, record: '20 fléchettes', moyenne: '60,1 par volée', volee: 140 })
    expect(statistiques([s('doubles', 63, 21)], 'doubles')).toMatchObject({ record: '33\u00a0%', volee: null })
    expect(statistiques([], 'horloge')).toBe(null)
  })
  it('un record demande une séance d’avant', () => {
    expect(recordBattu([], s('horloge', 40))).toBe(false)
    expect(recordBattu([s('horloge', 50)], s('horloge', 40))).toBe(true)
    expect(recordBattu([s('doubles', 63, 20)], s('doubles', 63, 20))).toBe(false)
  })
})
