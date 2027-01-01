// Le parcours d'une course et ce qu'on en déduit : allure, écart avec le premier. Pur et testé.
import { afficherValeur, lireNombre } from '../records/valeurs.js'

const TEMPS = { unite: 'temps' }
const temps = (s) => afficherValeur(Math.round(s), TEMPS)
const mesure = (n, suffixe) => afficherValeur(n, { unite: 'points', suffixe })

/** Ce qu'on demande selon le sport. options.allure du compteur : 'km', 'kmh' ou '100m' ; absent, pas de parcours. */
const ALLURES = {
  km: { metres: false, texte: (s, km) => `${temps(s / km)} au km` },
  kmh: { metres: false, texte: (s, km) => mesure(Math.round((km / s) * 36000) / 10, 'km/h') },
  '100m': { metres: true, texte: (s, km) => `${temps(s / (km * 10))} aux 100 m` },
}
export const enMetres = (allure) => ALLURES[allure].metres

/** Champs { lieu, distance, deniv } (textes) → { parcours : { lieu, km, deniv } ou null si tout est vide } ou { erreur }. */
export function parcoursSaisi({ lieu = '', distance = '', deniv = '' }, allure) {
  const vide = (t) => t.trim() === ''
  const [d, montee] = [lireNombre(distance), lireNombre(deniv)]
  if (!vide(distance) && !d) return { erreur: 'La distance est illisible. Écris un nombre, comme 10 ou 10,5.' }
  if (!vide(deniv) && montee === null && Number(deniv) !== 0) return { erreur: 'Le dénivelé est illisible. Écris un nombre de mètres.' }
  if ([lieu, distance, deniv].every(vide)) return { parcours: null }
  return { parcours: { lieu: lieu.trim(), km: d && enMetres(allure) ? d / 1000 : d, deniv: montee } }
}

/** « Le tour du lac, 10 km, 250 m D+ », ou null. */
export function texteParcours({ parcours, options }) {
  if (!parcours) return null
  const { lieu, km, deniv } = parcours
  return [lieu, km && (enMetres(options.allure) ? mesure(Math.round(km * 1000), 'm') : mesure(km, 'km')), deniv && mesure(deniv, 'm\u00a0D+')].filter(Boolean).join(', ')
}

/** Sous le nom de chacun : « 5:15 au km, 1:40 derrière », « abandon », ou '' tant qu'on l'attend. */
export function resumesCourse({ parcours, options }, etat) {
  const meilleur = Math.min(...etat.camps.filter((c) => c.s !== null).map((c) => Math.round(c.s)))
  return etat.camps.map(({ s, abandon }) => {
    if (abandon) return 'abandon'
    if (s === null) return ''
    const ecart = Math.round(s) - meilleur
    return [parcours?.km && ALLURES[options.allure].texte(s, parcours.km), ecart > 0 && `${temps(ecart)} derrière`].filter(Boolean).join(', ')
  })
}
