import { describe, expect, it } from 'vitest'
import { messageErreur } from './erreurs.js'

describe('messageErreur', () => {
  it('traduit une clé SQL', () => {
    expect(messageErreur({ message: 'invitation_expiree', code: 'P0001' })).toMatch(/expiré/)
  })
  it('traduit un code Postgres', () => {
    expect(messageErreur({ message: 'duplicate key…', code: '23505' })).toMatch(/existe déjà/)
  })
  it('message générique sinon, rien sans erreur', () => {
    expect(messageErreur({ message: 'autre' })).toMatch(/réessaie/)
    expect(messageErreur(null)).toBeNull()
  })
})
