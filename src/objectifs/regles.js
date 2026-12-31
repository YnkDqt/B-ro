// Objectifs maison : phrases, droits, points gagnés. Pur et testé (la base refait tous les calculs).
import { afficherValeur, bat } from '../records/valeurs.js'

/** « 10 km en 50:00 ou moins », « Pompes d'affilée : 60 ou plus ». */
export function phraseObjectif(objectif, discipline) {
  const v = afficherValeur(objectif.seuil, discipline)
  const borne = discipline.sens === 'min' ? 'ou moins' : 'ou plus'
  return discipline.unite === 'temps' ? `${discipline.nom} en ${v} ${borne}` : `${discipline.nom} : ${v} ${borne}`
}

export const atteintAvec = (objectif, valeur, sens) =>
  (sens === 'min' ? Number(valeur) <= Number(objectif.seuil) : Number(valeur) >= Number(objectif.seuil))

/** Qui s'en approche cette saison, le plus près d'abord : [{ joueurId, valeur, part (0 à 1), reussi }]. marques : performances de la saison ; reussi seulement si la base l'a compté (photo, confirmation). */
export function progressionObjectif(objectif, discipline, marques, atteints) {
  const meilleures = new Map()
  for (const m of marques) {
    if (m.discipline_id !== discipline.id) continue
    const v = Number(m.valeur)
    if (!meilleures.has(m.joueur_id) || bat(v, meilleures.get(m.joueur_id), discipline.sens)) meilleures.set(m.joueur_id, v)
  }
  const seuil = Number(objectif.seuil)
  return [...meilleures].map(([joueurId, valeur]) => ({
    joueurId, valeur, part: Math.max(0, Math.min(1, (discipline.sens === 'min' ? seuil / valeur : valeur / seuil) || 0)),
    reussi: atteints.some((a) => a.objectif_id === objectif.id && a.joueur_id === joueurId),
  })).sort((a, b) => Number(b.reussi) - Number(a.reussi) || b.part - a.part)
}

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
