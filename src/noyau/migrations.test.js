import { describe, expect, it } from 'vitest'
import { etatMigrations } from './migrations.js'

describe('etatMigrations', () => {
  const attendues = ['01_a.sql', '02_b.sql', '03_c.sql']

  it('tout est à jour', () => {
    const e = etatMigrations(attendues, ['01_a.sql', '02_b.sql', '03_c.sql'])
    expect(e.aJour).toBe(true)
    expect(e.manquantes).toEqual([])
  })

  it('signale les fichiers non exécutés dans l’ordre', () => {
    const e = etatMigrations(attendues, ['02_b.sql'])
    expect(e.aJour).toBe(false)
    expect(e.manquantes).toEqual(['01_a.sql', '03_c.sql'])
  })

  it('table absente : tout manque', () => {
    expect(etatMigrations(attendues, null).manquantes).toEqual(attendues)
  })

  it('repère un fichier en base inconnu de l’app (app pas à jour)', () => {
    expect(etatMigrations(attendues, ['01_a.sql', '09_z.sql']).inconnues).toEqual(['09_z.sql'])
  })
})
