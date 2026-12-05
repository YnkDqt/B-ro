import { describe, expect, it } from 'vitest'
import { resoudreTheme } from './theme.js'

describe('resoudreTheme', () => {
  it('respecte le choix enregistré', () => {
    expect(resoudreTheme('clair', true)).toBe('clair')
    expect(resoudreTheme('sombre', false)).toBe('sombre')
  })
  it('suit le système sinon', () => {
    expect(resoudreTheme(null, true)).toBe('sombre')
    expect(resoudreTheme('bleu', false)).toBe('clair')
  })
})
