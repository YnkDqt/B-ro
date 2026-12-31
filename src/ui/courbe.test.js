import { describe, expect, it } from 'vitest'
import { echelles, plusProche, trace, valeurA } from './courbe.js'

const points = [{ x: 0, y: 50 }, { x: 10, y: 40 }]

describe('courbes', () => {
  it('le meilleur est en haut, dans les deux sens', () => {
    const max = echelles({ series: [{ points }] }, 116, 120)
    const min = echelles({ series: [{ points }], sens: 'min' }, 116, 120)
    expect([max.py(50), max.py(40), min.py(50), min.py(40)]).toEqual([10, 110, 110, 10])
    expect(trace(points, max)).toBe('M8.0 10.0 L108.0 110.0')
  })
  it('la ligne à atteindre élargit l’échelle, et une valeur unique reste au milieu', () => {
    expect(echelles({ series: [{ points }], repere: [{ x: 0, y: 30 }, { x: 20, y: 30 }] }, 100, 100)).toMatchObject({ bornes: [30, 50], dates: [0, 20] })
    expect(echelles({ series: [{ points: [points[0]] }] }, 100, 100).py(50)).toBe(50)
  })
  it('lit la valeur à une date', () => {
    expect([valeurA(points, 9), valeurA(points, 10), valeurA(points, -1)]).toEqual([50, 40, null])
    expect(plusProche([0, 10], (x) => x * 10, 70)).toBe(10)
  })
})
