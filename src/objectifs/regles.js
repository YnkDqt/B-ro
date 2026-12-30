// Objectifs maison : phrases, droits, points gagnés. Pur et testé (la base refait tous les calculs).
import { afficherValeur } from '../records/valeurs.js'

/** « 10 km en 50:00 ou moins », « Pompes d'affilée : 60 ou plus ». */
export function phraseObjectif(objectif, discipline) {
  const v = afficherValeur(objectif.seuil, discipline)
  const borne = discipline.sens === 'min' ? 'ou moins' : 'ou plus'
  return discipline.unite === 'temps' ? `${discipline.nom} en ${v} ${borne}` : `${discipline.nom} : ${v} ${borne}`
}

export const atteintAvec = (objectif, valeur, sens) =>
  (sens === 'min' ? Number(valeur) <= Number(objectif.seuil) : Number(valeur) >= Number(objectif.seuil))

/** Points que cette marque ajoute à la saison : le meilleur palier atteint, moins ce que le joueur a déjà pour ce record. */
export function bonusGagne({ objectifs, atteints, discipline, joueurId, valeur }) {
  const paliers = objectifs.filter((o) => o.discipline_id === discipline.id)
  const meilleur = Math.max(0, ...paliers.filter((o) => o.accepte_le && atteintAvec(o, valeur, discipline.sens)).map((o) => o.points))
  const deja = atteints.find((a) => a.joueur_id === joueurId && paliers.some((o) => o.id === a.objectif_id))?.points ?? 0
  return Math.max(0, meilleur - deja)
}

export function droitsObjectif(objectif, userId, proprietaire) {
  const mien = objectif.propose_par === userId
  return {
    peutAccepter: !objectif.accepte_le && !mien,
    peutRetirer: !objectif.accepte_le || mien || proprietaire,
  }
}
