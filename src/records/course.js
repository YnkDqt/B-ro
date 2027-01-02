// Le temps d'une course devient une marque, sans le retaper. Pur et testé.
import { enMetres } from '../parties/course.js'
import { catalogue, cleNom, distanceDe } from './catalogue.js'
import { estTrail } from './valeurs.js'

/** Les sports où l'on court seul contre le chrono sur une distance. Relais, orientation et jeu de piste ne font pas un record perso. */
const SPORTS = {
  course: { categorie: 'Course à pied', allure: 'km', avant: '' },
  velo: { categorie: 'Vélo', allure: 'kmh', avant: 'Vélo ' },
  natation: { categorie: 'Natation', allure: '100m', avant: 'Natation ' },
}
const PRES = 0.005 // 21,1 km ou 21,0975 km : c'est le même semi
const proche = (a, b) => Math.abs(a - b) <= b * PRES

export const courseEnSolo = (modele) => Boolean(SPORTS[modele?.cle])

const nombre = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',')
function nomDistance({ avant, allure }, km) {
  if (!avant && proche(km, 21.0975)) return 'Semi-marathon'
  if (!avant && proche(km, 42.195)) return 'Marathon'
  return `${avant}${enMetres(allure) ? `${nombre(km * 1000)} m` : `${nombre(km)} km`}`
}

/** 2712 → { h: '', m: '45', s: '12' }, les champs de SaisieValeur. */
export function champsTemps(secondes) {
  const total = Math.round(secondes)
  const h = Math.floor(total / 3600)
  return { h: h ? String(h) : '', m: String(Math.floor((total % 3600) / 60)), s: String(total % 60) }
}

/**
 * Les records où ce temps peut entrer : celui de la distance (à créer s'il n'existe pas), et le trail s'il y avait de la montée.
 * parcours : { km, deniv } ou null. → [{ record, champs }], vide si la distance est inconnue.
 */
export function recordsDeCourse({ modele, parcours, temps, groupe }) {
  const sport = SPORTS[modele?.cle]
  if (!sport || !parcours?.km) return []
  const { km, deniv } = parcours
  const champs = champsTemps(temps)
  const records = catalogue(groupe)
  const nom = nomDistance(sport, km)
  const existant = records.find((r) => r.unite === 'temps' && r.sens === 'min' && (cleNom(r.nom) === cleNom(nom)
    || (cleNom(r.categorie) === cleNom(sport.categorie) && proche(distanceDe(r.nom) ?? Infinity, km))))
  const pris = groupe.disciplines.some((d) => cleNom(d.nom) === cleNom(nom))
  const aCreer = { id: `idee:${nom}`, idee: true, nom, categorie: sport.categorie, unite: 'temps', sens: 'min', suffixe: null }
  const trail = modele.cle === 'course' && deniv > 0 && records.find(estTrail)
  return [
    (existant || !pris) && { record: existant ?? aCreer, champs },
    trail && { record: trail, champs: { km: nombre(km), deniv: String(Math.round(deniv)), ...champs } },
  ].filter(Boolean)
}
