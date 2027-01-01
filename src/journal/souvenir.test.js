import { expect, it } from 'vitest'
import { choisirSouvenir } from './souvenir.js'

it('choisit la photo, sinon le jour le plus proche', () => {
  const le = new Date('2027-12-31T12:00:00')
  const [loin, pres] = [{ id: 'a', joue_le: '2026-12-29T12:00:00' }, { id: 'b', joue_le: '2026-12-31T20:00:00' }]
  expect(choisirSouvenir({ matchs: [loin, pres], marques: [] }, le).element.id).toBe('b')
  expect(choisirSouvenir({ matchs: [{ ...loin, photo_chemin: 'x' }, pres], marques: [] }, le).element.id).toBe('a')
  expect(choisirSouvenir({ matchs: [], marques: [{ id: 'p', realise_le: '2026-12-31' }] }, le)).toMatchObject({ genre: 'marque', element: { saisi_le: '2026-12-31' } })
  expect(choisirSouvenir({ matchs: [], marques: [] }, le)).toBe(null)
})
