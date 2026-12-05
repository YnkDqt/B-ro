import { describe, expect, it } from 'vitest'
import { lienInvitation, lireCodeInvitation, normaliserCode } from './invitation.js'

describe('invitation', () => {
  it('construit le lien', () => {
    expect(lienInvitation('https://b-ro.fr', 'AB12CD34EF')).toBe('https://b-ro.fr/?invitation=AB12CD34EF')
  })
  it('lit le code dans l’adresse', () => {
    expect(lireCodeInvitation('?invitation=ab12cd34ef')).toBe('AB12CD34EF')
    expect(lireCodeInvitation('')).toBeNull()
  })
  it('accepte un code tapé ou un lien collé', () => {
    expect(normaliserCode(' ab12 cd34-ef ')).toBe('AB12CD34EF')
    expect(normaliserCode('https://x.fr/?invitation=AB12CD34EF')).toBe('AB12CD34EF')
    expect(normaliserCode('abc')).toBeNull()
  })
})
