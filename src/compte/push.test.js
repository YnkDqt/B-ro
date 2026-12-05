import { describe, expect, it } from 'vitest'
import { base64urlVersOctets, obstaclePush } from './push.js'

describe('push', () => {
  it('décode le base64url sans remplissage', () => {
    expect([...base64urlVersOctets('AQID_-8')]).toEqual([1, 2, 3, 255, 239])
  })
  it('explique ce qui manque', () => {
    expect(obstaclePush({ serviceWorker: true, notification: true, pushManager: true, installee: false })).toBeNull()
    expect(obstaclePush({ serviceWorker: true, notification: false, pushManager: false, installee: false })).toMatch(/écran d’accueil/)
    expect(obstaclePush({ serviceWorker: false })).toMatch(/navigateur/)
  })
})
