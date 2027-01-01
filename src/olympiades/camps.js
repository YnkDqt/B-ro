// Les camps d'une épreuve : une personne, une équipe fixe, ou des équipes du moment. Pur et testé.
import { compteursDe } from '../jeux/catalogue.js'
import { enumerer, joueurDe } from '../groupes/joueurs.js'

const memes = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

/** « Les Rouges » si c'est une équipe fixe au complet, sinon les noms. */
export const nomCamp = (joueurs, equipes, nom) => equipes.find((e) => e.joueurs.length > 1 && memes(e.joueurs, joueurs))?.nom ?? enumerer(joueurs.map(nom))

/** L'olympiade sans qui anime l'épreuve : il ne joue pas, et son équipe garde son nom sans lui. */
export const sansAnimateur = ({ participants, equipes }, { animateur }) => {
  const joue = (id) => id !== animateur
  return { participants: participants.filter(joue), equipes: equipes.map((e) => ({ ...e, joueurs: e.joueurs.filter(joue) })) }
}

/** Les camps connus d'avance, [[id…]] ; pour les équipes du moment, celles déjà notées ou []. classes : les camps d'une épreuve notée, ou null. */
export function campsPrevus({ genre }, { participants, equipes }, classes) {
  if (genre === 'seul') return participants.map((id) => [id])
  if (genre === 'equipes') return equipes.map((e) => e.joueurs).filter((j) => j.length)
  return classes?.map((c) => c.joueurs) ?? []
}

/** Chaque camp comme quelqu'un à toucher : { id, nom, couleur }. L'identifiant réunit ceux de ses joueurs. */
export const enPersonnes = (camps, groupe, equipes, nom) => camps.map((c) => ({ id: c.join(), nom: nomCamp(c, equipes, nom), couleur: joueurDe(groupe, c[0])?.couleur }))

/** Places choisies → camps à envoyer. */
export const depuisPersonnes = (camps) => camps.map((c) => ({ ...c, joueurs: c.joueurs.flatMap((id) => id.split(',')) }))

/** Peut-on la compter dans l'app ? À deux camps toujours ; à plus, seulement chacun pour soi avec un compteur qui le permet. */
export const comptable = (modele, genre, camps) => genre === 'melange' || camps.length === 2 || (camps.every((c) => c.length === 1) && compteursDe(modele).some((c) => c.camps !== 'deux'))
