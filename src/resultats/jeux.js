// Façon de jouer proposée à la saisie. Pur et testé.
import { modeleDe, surUneSaison } from '../jeux/catalogue.js'

const SANS_EQUIPE = ['monopoly', 'uno', 'skyjo', 'mariokart']

/** Vrai si ce jeu se joue plutôt chacun pour soi : comme la dernière partie, sinon selon le jeu. */
export function chacunPourSoi(jeu, resultats) {
  const derniere = resultats.find((r) => r.discipline_id === jeu.id)
  if (derniere) return derniere.camps.length > 2
  const modele = modeleDe(jeu)
  return SANS_EQUIPE.includes(modele?.cle) || surUneSaison(jeu) || modele?.compteurs[0]?.camps === 'solo'
}
