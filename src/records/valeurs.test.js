import { describe, expect, it } from 'vitest'
import { afficherValeur, bat, detailTrail, lireNombre, trailSaisi, valeurSaisie } from './valeurs.js'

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
  it('lit un nombre', () => {
    expect(valeurSaisie({ n: '18 432 000' }, { unite: 'points' })).toBe(18432000)
    expect(lireNombre('12,5')).toBe(12.5)
    expect(lireNombre('-3')).toBeNull()
    expect(lireNombre('')).toBeNull()
  })
  it('lit un trail : distance et dénivelé donnent le km-effort', () => {
    const marque = trailSaisi({ km: '41', deniv: '1 915' })
    expect(marque).toEqual({ valeur: 60.15, distance_km: 41, denivele_m: 1915 })
    expect(detailTrail(marque)).toBe('41\u00a0km, 1\u202f915\u00a0m\u00a0D+')
    expect(detailTrail({ valeur: 60 })).toBeNull()
    expect(valeurSaisie({ km: '10,5' }, { unite: 'points', suffixe: 'km-effort' })).toBe(10.5)
    expect(trailSaisi({ km: '', deniv: '1915' })).toBeNull()
    expect(trailSaisi({ km: '41', deniv: '19,15' })).toBeNull()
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
