import { describe, expect, it } from 'vitest'
import { relire, seRetient } from './memoire.js'

describe('revenir où on était', () => {
  const texte = (plus) => JSON.stringify({ qui: 'u', page: 'jeu', params: { id: 'd' }, quand: 1000, ...plus })
  it('rouvre la page pendant une heure, pour le même compte', () => {
    expect(relire(texte(), 'u', 60000)).toEqual({ page: 'jeu', params: { id: 'd' } })
    expect([relire(texte(), 'u', 3601001), relire(texte(), 'v', 60000), relire(texte({ page: 'accueil' }), 'u', 60000)]).toEqual([null, null, null])
  })
  it('ignore ce qui est vide, abîmé ou inconnu', () => {
    expect([relire(null, 'u'), relire('{', 'u'), relire(texte({ page: 'vieille' }), 'u', 2000), relire(texte({ params: null }), 'u', 2000)]).toEqual([null, null, null, null])
  })
  it('ne retient ni les formulaires ni des données, mais bien une partie en cours', () => {
    expect([seRetient('match', {}), seRetient('jeu', { jeu: { nom: 'x' } }), seRetient('partie', { id: 'p' }), seRetient('records', {})]).toEqual([false, false, true, true])
  })
})
