import { describe, expect, it } from 'vitest'
import { contenuProfil, nomARendre } from './profil.js'

describe('profil', () => {
  const le = new Date('2026-12-31')
  it('dit ce qu’un profil contient', () => {
    expect(contenuProfil({ parties: 14, records: 1, derniere: '2026-12-30' }, le)).toBe('14 parties et 1 marque. Dernière fois : 30 déc.')
    expect(contenuProfil({ parties: 0, records: 2, derniere: '2026-06-03' }, le)).toBe('2 marques. Dernière fois : 3 juin')
    expect(contenuProfil({ parties: 0, records: 0, derniere: null }, le)).toBe('Rien n’est encore noté à ce nom.')
  })
  it('propose le nom d’avant, sauf s’il est déjà celui de la personne', () => {
    expect(nomARendre({ nom: 'Julie', nom_avant: 'Karim' })).toBe('Karim')
    expect(nomARendre({ nom: 'Karim', nom_avant: 'karim' })).toBe('')
    expect(nomARendre({ nom: 'Karim', nom_avant: null })).toBe('')
  })
})
