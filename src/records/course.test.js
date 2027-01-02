import { describe, expect, it } from 'vitest'
import { champsTemps, courseEnSolo, recordsDeCourse } from './course.js'
import { trailSaisi, valeurSaisie } from './valeurs.js'

const course = { cle: 'course' }
const d = (nom, plus = {}) => ({ id: nom, nom, mode: 'performance', unite: 'temps', sens: 'min', categorie: null, ...plus })
const groupe = (...disciplines) => ({ disciplines })
const noms = (...args) => recordsDeCourse(...args).map((x) => x.record.nom)

describe('un temps de course devient une marque', () => {
  it('se relit à l’identique dans la saisie d’un record', () => {
    for (const s of [45, 2712, 3753]) expect(valeurSaisie(champsTemps(s), { unite: 'temps' })).toBe(s)
  })
  it('retrouve le record de la distance, ou le crée', () => {
    expect(recordsDeCourse({ modele: course, parcours: { km: 10 }, temps: 2712, groupe: groupe(d('10 km')) })[0].record.id).toBe('10 km')
    expect(noms({ modele: course, parcours: { km: 21.1 }, temps: 6000, groupe: groupe() })).toEqual(['Semi-marathon'])
    expect(noms({ modele: course, parcours: { km: 7.5 }, temps: 2000, groupe: groupe() })).toEqual(['7,5 km'])
    expect(noms({ modele: course, parcours: { km: 10 }, temps: 2712, groupe: groupe(d('Les 10 km du lac', { categorie: 'Course à pied' }), d('10 km', { archivee: true })) })).toEqual(['Les 10 km du lac'])
  })
  it('ne mélange pas les sports', () => {
    const g = groupe(d('10 km', { categorie: 'Course à pied' }))
    expect(noms({ modele: { cle: 'velo' }, parcours: { km: 10 }, temps: 1200, groupe: g })).toEqual(['Vélo 10 km'])
    expect(noms({ modele: { cle: 'natation' }, parcours: { km: 0.4 }, temps: 480, groupe: g })).toEqual(['Natation 400 m'])
  })
  it('propose aussi le trail quand ça monte', () => {
    const [, trail] = recordsDeCourse({ modele: course, parcours: { km: 12.5, deniv: 600 }, temps: 5400, groupe: groupe() })
    expect(trail.record.nom).toBe('Trail le plus dur')
    expect(trailSaisi(trail.champs)).toEqual({ valeur: 18.5, distance_km: 12.5, denivele_m: 600, duree_s: 5400 })
  })
  it('ne devine rien sans distance, ni en relais', () => {
    expect(recordsDeCourse({ modele: course, parcours: null, temps: 2712, groupe: groupe() })).toEqual([])
    expect([courseEnSolo(course), courseEnSolo({ cle: 'relais' }), courseEnSolo(null)]).toEqual([true, false, false])
  })
})
