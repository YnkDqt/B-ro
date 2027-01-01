import { describe, expect, it } from 'vitest'
import { afficherValeur, bat, detailTrail, ecartEntre, lireNombre, lireTemps, passeDevant, tempsTape, trailSaisi, valeurSaisie } from './valeurs.js'

const temps = { unite: 'temps' }

describe('valeurs', () => {
  it('lit un temps en trois cases', () => {
    expect(valeurSaisie({ h: '', m: '21', s: '48' }, temps)).toBe(1308)
    expect(valeurSaisie({ h: '1', m: '2', s: '3' }, temps)).toBe(3723)
    expect(valeurSaisie({ s: '9,58' }, temps)).toBe(9.58)
    expect(valeurSaisie({ s: '90' }, temps)).toBe(90)
    expect(valeurSaisie({ h: '', m: '', s: '' }, temps)).toBeNull()
    expect(valeurSaisie({ m: '0', s: '0' }, temps)).toBeNull()
    expect(valeurSaisie({ m: 'x' }, temps)).toBeNull()
  })
  it('lit un temps tapé chiffre par chiffre', () => {
    expect(['', '5', '523', '5230', '10233', '0:05', '0:0', '52:3'].map(tempsTape)).toEqual(['', '0:05', '5:23', '52:30', '1:02:33', '0:05', '', '5:23'])
    expect(['52:30', '1:02:33', '90:00', '52:80', '1:70:00', ''].map(lireTemps)).toEqual([3150, 3753, 5400, null, null, null])
  })
  it('lit un nombre', () => {
    expect(valeurSaisie({ n: '18 432 000' }, { unite: 'points' })).toBe(18432000)
    expect(lireNombre('12,5')).toBe(12.5)
    expect(lireNombre('-3')).toBeNull()
    expect(lireNombre('')).toBeNull()
  })
  it('lit un trail : distance et dénivelé donnent le km-effort', () => {
    const marque = trailSaisi({ km: '41', deniv: '1 915' })
    expect(marque).toEqual({ valeur: 60.15, distance_km: 41, denivele_m: 1915, duree_s: null })
    expect(detailTrail(marque)).toBe('41\u00a0km, 1\u202f915\u00a0m\u00a0D+')
    expect(detailTrail({ valeur: 60 })).toBeNull()
    expect(valeurSaisie({ km: '10,5' }, { unite: 'points', suffixe: 'km-effort' })).toBe(10.5)
    expect(trailSaisi({ km: '', deniv: '1915' })).toBeNull()
    expect(trailSaisi({ km: '41', deniv: '19,15' })).toBeNull()
  })
  it('lit le temps d’un trail, facultatif', () => {
    const marque = trailSaisi({ km: '41', deniv: '1915', h: '6', m: '12', s: '' })
    expect(marque.duree_s).toBe(22320)
    expect(detailTrail(marque)).toBe('41\u00a0km, 1\u202f915\u00a0m\u00a0D+ en\u00a06:12:00')
    expect(trailSaisi({ km: '41', deniv: '', h: '', m: '' }).duree_s).toBeNull()
    expect(trailSaisi({ km: '41', deniv: '', h: '6..' })).toBeNull()
  })
  it('départage au temps à effort égal seulement', () => {
    const marque = (valeur, duree_s) => ({ valeur, duree_s })
    const devant = (a, b) => passeDevant(a, b, 'max')
    expect([devant(marque(60, 100), marque(60, 200)), devant(marque(60, 200), marque(60, 100)), devant(marque(60, 100), marque(60, 100))]).toEqual([true, false, false])
    expect([devant(marque(60, 100), marque(60, null)), devant(marque(60, null), marque(60, 100)), devant(marque(61, null), marque(60, 100))]).toEqual([true, false, true])
    const trail = { unite: 'points', suffixe: 'km-effort' }
    expect([ecartEntre(marque(60, 3900), marque(60, 3600), trail), ecartEntre(marque(61, 1), marque(60, 1), trail), ecartEntre(marque(60, null), marque(60, 1), trail)])
      .toEqual(['5:00', '1\u00a0km-effort', null])
  })
  it('affiche', () => {
    expect(afficherValeur(1308, temps)).toBe('21:48')
    expect(afficherValeur(3723, temps)).toBe('1:02:03')
    expect(afficherValeur(9.58, temps)).toBe('9,58\u00a0s')
    expect(afficherValeur(83.4, temps)).toBe('1:23,40')
    expect(afficherValeur(18432000, { unite: 'points' })).toBe('18\u202f432\u202f000')
    expect(afficherValeur('31', { unite: 'points', suffixe: 'm' })).toBe('31\u00a0m')
  })
  it('compare selon le sens', () => {
    expect(bat(10, 12, 'min')).toBe(true)
    expect(bat(10, 12, 'max')).toBe(false)
    expect(bat(12, 12, 'max')).toBe(false)
  })
})
