// Les saisons en cours d'un jeu. Pur et testé.
import { nomSaison, saisonDe } from '../palmares/calcul.js'
import { dateLongue, jourLocal } from '../noyau/temps.js'

/** Vrai tant que son classement final n'est pas noté ; effacé, la saison reprend. */
export const enCours = (s) => !s.annee_id && (!s.resultat || s.resultat.statut === 'annule')

export const saisonDuJeu = (saisons, jeuId) => saisons.find((s) => s.discipline_id === jeuId && enCours(s))

/** La saison dont le classement est noté, mais pas encore confirmé. */
export const saisonAConfirmer = (saisons, jeuId) => saisons.find((s) => s.discipline_id === jeuId && ['en_attente', 'conteste'].includes(s.resultat?.statut))

/** Celles qui finissent le plus tôt d'abord ; sans date de fin, après. */
export const parFin = (saisons) => [...saisons].sort((a, b) => ((a.fin ?? '9') < (b.fin ?? '9') ? -1 : 1))

/** Ce qu'on propose en lançant : le premier nom libre et sa fin. enSaison : « 26/27 » jusqu'au 31 mai, sinon « 2027 » jusqu'au 31 décembre. */
export function saisonAProposer(noms, enSaison, maintenant = new Date()) {
  let annee = enSaison ? saisonDe(maintenant) : maintenant.getFullYear()
  const nommer = () => (enSaison ? nomSaison(annee) : String(annee))
  while (noms.includes(nommer())) annee += 1
  const fin = enSaison ? `${annee + 1}-05-31` : `${annee}-12-31`
  return { nom: nommer(), fin: fin > jourLocal(maintenant) ? fin : '' }
}

/** Où elle en est, en une phrase. */
export function etatFin(saison, maintenant = new Date()) {
  if (!saison.fin) return 'En cours, sans date de fin'
  return saison.fin > jourLocal(maintenant) ? `Jusqu’au ${dateLongue(saison.fin, maintenant)}` : 'C’est fini ? Notez le classement'
}
