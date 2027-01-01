import { expect, it } from 'vitest'
import { depuisQuand, nomTitre, titreDuMatch, titresDe } from './titres.js'

const titres = [{ discipline_id: 'd', joueurs: ['m', 'l'], resultat_id: 'r', defenses: 0 }, { discipline_id: 'e', joueurs: ['k'], resultat_id: 's', defenses: 2 }]

it('nomme les titres et retrouve qui les tient', () => {
  expect(titres.map(nomTitre)).toEqual(['Co-champions du monde', 'Champion du monde'])
  expect(titreDuMatch(titres, 'r')).toBe(titres[0])
  expect(titreDuMatch(titres, 'x')).toBe(null)
  expect(titresDe(titres, 'k')).toEqual([titres[1]])
  expect(titres.map((t) => depuisQuand(t, '31 déc.'))).toEqual(['depuis le 31 déc.', 'depuis le 31 déc., défendu 2 fois'])
})
