import { describe, expect, it } from 'vitest'
import { codeComplet, emailValide, erreurPseudo, messageErreurAuth, normaliserCode, normaliserEmail, normaliserPseudo } from './saisie.js'

describe('e-mail', () => {
  it('normalise espaces et majuscules', () => {
    expect(normaliserEmail('  Ynk@Exemple.FR ')).toBe('ynk@exemple.fr')
  })
  it('valide les adresses plausibles seulement', () => {
    expect(emailValide('a@b.fr')).toBe(true)
    expect(emailValide('a@b')).toBe(false)
    expect(emailValide('a b@c.fr')).toBe(false)
    expect(emailValide(undefined)).toBe(false)
  })
})

describe('code à 6 chiffres', () => {
  it('garde uniquement les chiffres, 6 au plus', () => {
    expect(normaliserCode('123 456')).toBe('123456')
    expect(normaliserCode('12-34-56-78')).toBe('123456')
    expect(normaliserCode(null)).toBe('')
  })
  it('exige exactement 6 chiffres', () => {
    expect(codeComplet('123456')).toBe(true)
    expect(codeComplet('12345')).toBe(false)
    expect(codeComplet('12345a')).toBe(false)
  })
})

describe('pseudo', () => {
  it('nettoie les espaces', () => {
    expect(normaliserPseudo('  Ynk   le  boss ')).toBe('Ynk le boss')
  })
  it('borne la longueur', () => {
    expect(erreurPseudo('Y')).not.toBeNull()
    expect(erreurPseudo('Yn')).toBeNull()
    expect(erreurPseudo('x'.repeat(25))).not.toBeNull()
  })
})

describe('erreurs d’authentification', () => {
  it('traduit les cas connus', () => {
    expect(messageErreurAuth({ code: 'otp_expired' })).toMatch(/expiré/)
    expect(messageErreurAuth({ status: 429 })).toMatch(/Trop de demandes/)
    expect(messageErreurAuth({ code: 'signup_disabled' })).toMatch(/invitée/)
    expect(messageErreurAuth({})).toMatch(/réessaie/)
  })
})
