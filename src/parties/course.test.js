import { describe, expect, it } from 'vitest'
import { parcoursSaisi, resumesCourse, texteParcours } from './course.js'
import { deroule } from './deroule.js'
import { campsFinaux, rejouer } from './moteurs/index.js'
import { enPause, pointsAffiches } from './partie.js'

const p = (coups, plus = {}) => ({ moteur: 'chrono', options: { allure: 'km' }, camps: [['a'], ['b'], ['c']], coups, ...plus })

describe('course', () => {
  it('classe au temps, celui qui abandonne en dernier, et se corrige après l’arrivée', () => {
    const coups = [{ depart: 1000 }, { camp: 1, s: 3150.4 }, { camp: 0, s: 3150.9 }]
    expect(rejouer(p(coups)).fini).toBe(false)
    const fin = [...coups, { camp: 2, abandon: true }]
    expect(rejouer(p(fin)).fini).toBe(true)
    expect(campsFinaux(p(fin)).map((c) => [c.rang, c.score])).toEqual([[2, 3151], [1, 3150], [3, null]])
    expect(campsFinaux(p([...fin, { camp: 2, s: 3000 }])).map((c) => c.rang)).toEqual([3, 2, 1])
  })
  it('garde les temps à la même seconde, et l’égalité des montres', () => {
    const duo = (a, b) => campsFinaux({ ...p([{ camp: 0, s: a }, { camp: 1, s: b }]), camps: [['a'], ['b']] }).map((c) => [c.rang, c.score])
    expect(duo(60.1, 60.3)).toEqual([[1, 60], [2, 60]])
    expect(duo(60, 60)).toEqual([[1, 60], [1, 60]])
  })
  it('lit un parcours facultatif', () => {
    expect(parcoursSaisi({}, 'km')).toEqual({ parcours: null })
    expect(parcoursSaisi({ distance: '10,5', deniv: '250' }, 'km').parcours).toEqual({ lieu: '', km: 10.5, deniv: 250 })
    expect(parcoursSaisi({ distance: '400' }, '100m').parcours.km).toBe(0.4)
    expect(parcoursSaisi({ distance: '10', deniv: '0' }, 'km').parcours.deniv).toBeNull()
    expect(parcoursSaisi({ distance: 'dix' }, 'km').erreur).toMatch('distance')
    expect(parcoursSaisi({ deniv: 'x' }, 'km').erreur).toMatch('dénivelé')
  })
  it('dit le parcours, l’allure et l’écart', () => {
    const parcours = { lieu: 'Le tour du lac', km: 10, deniv: 250 }
    const course = p([{ camp: 0, s: 3250 }, { camp: 1, s: 3150 }, { camp: 2, abandon: true }], { parcours })
    expect(texteParcours(course)).toBe('Le tour du lac, 10\u00a0km, 250\u00a0m\u00a0D+')
    expect(texteParcours({ parcours: { lieu: '', km: 0.4, deniv: null }, options: { allure: '100m' } })).toBe('400\u00a0m')
    expect(texteParcours(p([]))).toBeNull()
    expect(deroule(course)).toMatchObject({ resumes: ['5:25 au km, 1:40 derrière', '5:15 au km', 'abandon'], lignes: [] })
    expect(pointsAffiches(course)).toEqual(['54:10', '52:30', 'Abandon'])
    const [velo] = resumesCourse({ parcours: { km: 30 }, options: { allure: 'kmh' } }, { camps: [{ s: 3600 }] })
    const [nage] = resumesCourse({ parcours: { km: 0.4 }, options: { allure: '100m' } }, { camps: [{ s: 420 }] })
    expect([velo, nage]).toEqual(['30\u00a0km/h', '1:45 aux 100 m'])
    expect(resumesCourse({ options: { allure: null } }, { camps: [{ s: 60 }] })).toEqual([''])
  })
  it('n’est pas en pause pendant qu’on court', () => {
    const le = new Date('2027-02-06T12:00:00Z')
    const pause = (maj_le) => enPause({ maj_le, notes_partie: [], etat: p([]) }, le)
    expect([pause('2027-02-06T09:00:00Z'), pause('2027-02-04T09:00:00Z')]).toEqual([false, true])
  })
})
