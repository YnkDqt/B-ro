// Lecture d'une partie enregistrée. Pur et testé.
import { enumerer, nommer } from '../groupes/joueurs.js'
import { ecrireScore } from '../resultats/scores.js'
import { rejouer, scoresDe } from './moteurs/index.js'

/** Points affichés pour chaque camp, selon le compteur : ce qu'il reste au 501, les sets et les jeux au tennis… */
export function pointsAffiches(partie, etat = rejouer(partie)) {
  switch (partie.moteur) {
    case 'x01': return etat.camps.map((c) => c.reste)
    case 'echanges': return etat.fini ? etat.manches.map((m, i) => (partie.options.manches > 1 ? m : etat.sets.at(-1)[i])) : etat.points
    case 'tennis': return etat.fini ? etat.manches : etat.jeux
    case 'manches': return etat.totaux
    case 'chrono': return scoresDe(partie, etat).map((s, i) => (etat.camps[i].abandon ? 'Abandon' : ecrireScore(s, true) ?? ''))
    default: return null
  }
}

export const nomsCamps = (partie, groupe, moiId) => partie.camps.map((c) => enumerer(c.map(nommer(groupe, moiId, 'Toi'))))

/** La version du serveur contient-elle seulement des coups que j'ai déjà ? Alors les miens sont en avance. */
export const enAvance = (miens, serveur) => serveur.length <= miens.length && serveur.every((c, i) => JSON.stringify(c) === JSON.stringify(miens[i]))

/** Les coups gardés sur ce téléphone (brouillon.js) doivent-ils encore partir ? serveur : la partie en base. Non si un autre téléphone a continué sans eux. */
export const aRenvoyer = (gardee, serveur) => Boolean(gardee) && serveur?.statut === 'en_cours' && (gardee.version === serveur.version || enAvance(gardee.etat.coups, serveur.etat.coups))

/** Message si la partie ne peut pas commencer, sinon null. */
export function erreurDepart(compteur, camps) {
  const { min = 2, max = 20 } = compteur
  if (camps.some((c) => c.length === 0) || camps.length < 2) return compteur.camps === 'deux' || camps.length === 2 ? 'Choisis au moins une personne de chaque côté.' : 'Choisis au moins 2 personnes.'
  if (camps.length < min || camps.length > max) return `Ce compteur se joue de ${min} à ${max}.`
  if (camps.some((c) => c.length > 6)) return '6 personnes par équipe au plus.'
  return null
}

const PAUSE_MS = 30 * 60 * 1000
const COURSE_MS = 24 * 60 * 60 * 1000
/** En pause : sans nouveau point depuis une demi-heure (un jour pour une course : on attend les arrivées), ou avec un mot ou une photo dessus. partie : la ligne en base. */
export const enPause = (partie, maintenant = new Date()) => partie.notes_partie.length > 0 || maintenant - new Date(partie.maj_le) > (partie.etat.moteur === 'chrono' ? COURSE_MS : PAUSE_MS)
