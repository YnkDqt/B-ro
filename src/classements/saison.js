// La saison d'un groupe : un an, trois mois, ou sans fin (groupes.saison, 23_saison.sql). Mêmes dates que la base. Pur et testé.
import { jourLocal } from '../noyau/temps.js'

export const DUREES_SAISON = [
  { id: 'annee', nom: 'Un an', mois: 12, titre: 'L’année', quand: 'cette année', aide: 'Du 1er janvier au 31 décembre. Ensuite les points repartent à zéro, et le bilan dit qui a gagné quoi.' },
  { id: 'trimestre', nom: 'Trois mois', mois: 3, titre: 'La saison', quand: 'cette saison', aide: 'Les points repartent à zéro tous les trois mois : les derniers ont vite une nouvelle chance.' },
  { id: 'jamais', nom: 'Sans fin', mois: null, titre: 'Au général', quand: 'au général', aide: 'Les points s’additionnent pour toujours. Personne n’est champion de la saison.' },
]
export const dureeDe = (saison) => DUREES_SAISON.find((d) => d.id === saison)

/** Premier jour de la saison en cours, « 2027-01-01 » (heure locale). */
export function debutSaison(saison, date = new Date()) {
  const { mois } = dureeDe(saison)
  return mois ? jourLocal(new Date(date.getFullYear(), Math.floor(date.getMonth() / mois) * mois, 1)) : '2000-01-01'
}

/** Dernier jour de la saison en cours, ou null si elle ne finit jamais. */
export function finSaison(saison, date = new Date()) {
  const { mois } = dureeDe(saison)
  return mois && new Date(date.getFullYear(), (Math.floor(date.getMonth() / mois) + 1) * mois, 0)
}

/** Nom d'une saison d'après son premier jour : « 2026 », « T4 2026 ». */
export function nomSaison(saison, debut) {
  const d = new Date(debut)
  return saison === 'trimestre' ? `T${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}` : String(d.getFullYear())
}
