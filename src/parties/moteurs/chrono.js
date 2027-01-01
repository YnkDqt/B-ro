// Une course : un départ, puis un temps par camp. Le plus petit temps gagne. Pur et testé.
import { copie } from './outils.js'

/**
 * Coups : { depart: millisecondes }, { camp, s: secondes } (à l'arrivée, ou lu sur une montre), { camp, abandon: true }.
 * Un nouveau temps remplace l'ancien, même une fois tout le monde arrivé (corrigeable).
 */
export const chrono = {
  corrigeable: true,
  creer: (_, nb) => ({ camps: Array.from({ length: nb }, () => ({ s: null, abandon: false })), depart: null, fini: false }),
  jouer(etat, { depart, camp, s = null, abandon = false }) {
    const e = copie(etat)
    if (depart) e.depart = depart
    else e.camps[camp] = { s, abandon }
    e.fini = e.camps.every((c) => c.s !== null || c.abandon)
    return e
  },
  cles: (e) => e.camps.map((c) => [c.s === null ? -Infinity : -c.s]),
  scores: (e) => e.camps.map((c) => (c.s === null ? null : Math.round(c.s))),
}
