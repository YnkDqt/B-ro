// L'enjeu d'une partie, choisi avant de jouer. Le gage surprise est tiré par la base à la fin (20_ambiance.sql). Pur et testé.
import { enumerer } from '../groupes/joueurs.js'

export const ENJEUX = [
  { id: null, nom: 'Rien' },
  { id: 'chambres', nom: 'Les chambres', texte: 'Le premier choisit sa chambre, puis le deuxième, et ainsi de suite.' },
  { id: 'addition', nom: 'L’addition', texte: 'Le dernier paye.' },
  { id: 'gage', nom: 'Un gage surprise', texte: 'Pour le dernier, tiré au hasard dans votre liste à la fin de la partie.' },
]
export const enjeuDe = (id) => ENJEUX.find((e) => e.id === (id ?? null))

/** De quoi remplir une liste vide. */
export const IDEES = ['Faire la vaisselle', 'Servir tout le monde ce soir', 'Chanter un refrain choisi par les autres', 'Raconter sa pire honte', 'Parler comme un roi jusqu’au dessert', 'Ranger le jeu']

/** Ce que l'enjeu donne, le match fini : « Choix des chambres : Léo, puis Karim. », « Gage pour Karim : faire la vaisselle. » camps : [{ rang, joueurs }]. */
export function phraseEnjeu(enjeu, camps, nom) {
  if (!enjeu) return null
  const rangs = [...new Set(camps.map((c) => c.rang))].sort((a, b) => a - b)
  const aux = (rang) => camps.filter((c) => c.rang === rang).flatMap((c) => c.joueurs).map(nom)
  if (enjeu.genre === 'chambres') {
    const exAequo = rangs.some((r) => camps.filter((c) => c.rang === r).length > 1)
    return `Choix des chambres : ${rangs.map((r) => enumerer(aux(r))).join(', puis ')}.${exAequo ? ' À égalité, tirez au sort.' : ''}`
  }
  if (rangs.length < 2) return 'Tout le monde à égalité : personne ne doit rien.'
  const derniers = enumerer(aux(rangs.at(-1)))
  return enjeu.genre === 'addition' ? `L’addition est pour ${derniers}.` : `Gage pour ${derniers} : ${enjeu.gage[0].toLowerCase()}${enjeu.gage.slice(1)}.`
}
