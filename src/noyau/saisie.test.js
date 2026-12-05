import { describe, expect, it } from 'vitest'
import { emailValide, erreurMotDePasse, erreurPseudo, messageErreurAuth, normaliserEmail, normaliserPseudo } from './saisie.js'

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

describe('mot de passe', () => {
  it('exige 8 caractères au moins, 72 au plus', () => {
    expect(erreurMotDePasse('1234567')).not.toBeNull()
    expect(erreurMotDePasse('12345678')).toBeNull()
    expect(erreurMotDePasse('x'.repeat(73))).not.toBeNull()
    expect(erreurMotDePasse(undefined)).not.toBeNull()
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
    expect(messageErreurAuth({ code: 'invalid_credentials' })).toMatch(/incorrect/)
    expect(messageErreurAuth({ code: 'user_already_exists' })).toMatch(/existe déjà/)
    expect(messageErreurAuth({ code: 'email_not_confirmed' })).toMatch(/confirmation/)
    expect(messageErreurAuth({ status: 429 })).toMatch(/Trop de tentatives/)
    expect(messageErreurAuth({})).toMatch(/réessaie/)
  })
})
