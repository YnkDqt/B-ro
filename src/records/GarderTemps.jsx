import { modeleDe } from '../jeux/catalogue.js'
import { jourLocal } from '../noyau/temps.js'
import { campsDe } from '../resultats/regles.js'
import { Btn } from '../ui/atomes.jsx'
import { champsTemps, courseEnSolo, recordsDeCourse } from './course.js'
import { afficherValeur } from './valeurs.js'

/** Après une course : mon temps rejoint mes records, déjà rempli. parcours : { km, deniv }, ou rien s'il n'est pas connu. */
export function GarderTemps({ resultat: r, parcours, app, variante }) {
  const { groupe, moi, donnees, allerA } = app
  const jeu = groupe.disciplines.find((d) => d.id === r.discipline_id)
  const modele = jeu && modeleDe(jeu)
  const temps = campsDe(r).find((c) => c.joueurs.length === 1 && c.joueurs[0] === moi.id)?.score ?? null
  if (temps === null || !courseEnSolo(modele) || groupe.archive_le) return null
  const jour = jourLocal(new Date(r.joue_le))
  const deja = donnees.performances.some((p) => p.joueur_id === moi.id && [p.valeur, p.duree_s].some((v) => Number(v) === Number(temps)) && jourLocal(new Date(p.realise_le)) === jour)
  if (deja) return <b>Ton temps est dans tes records ✓</b>
  const mot = afficherValeur(temps, { unite: 'temps' })
  const choix = recordsDeCourse({ modele, parcours, temps, groupe })
  if (!choix.length) return <Btn variante={variante} onClick={() => allerA('record', { depart: { champs: champsTemps(temps), jour } })}>Mettre {mot} dans mes records</Btn>
  return choix.map(({ record, champs }) => (
    <Btn key={record.id} variante={variante} onClick={() => allerA('marque', { record, depart: { champs, jour } })}>Mettre {mot} dans mes records ({record.nom.replace(/ /g, '\u00a0')})</Btn>
  ))
}
