// Ce qu'on peut dire d'un geste sur un match ou une marque. Pur et testé.
import { campsDe } from '../resultats/regles.js'
import { cotesDe } from '../resultats/phrases.js'

const PHRASES = {
  gagne: ['Facile.', 'Merci pour les points.', 'Tu veux des cours ?', 'Même pas transpiré.'],
  perdu: ['T’as eu de la chance.', 'Profite, ça va pas durer.', 'Je t’ai laissé gagner.', 'On remet ça quand tu veux.'],
  nul: ['On remet ça ?', 'T’as eu chaud.', 'J’ai retenu mes coups.'],
  public: ['Ça fait mal.', 'Quelqu’un a filmé ?', 'Respect.', 'On a tout vu.'],
  mienne: ['À qui le tour ?', 'Venez le chercher.', 'Et j’étais fatigué.'],
  autre: ['Respect.', 'Vent dans le dos ?', 'Ma grand-mère fait mieux.', 'Profite, ça va pas durer.'],
}

/** Les phrases prêtes d'un match, selon que moiId l'a gagné, perdu ou seulement regardé. */
export function phrasesMatch(resultat, moiId) {
  const mien = campsDe(resultat).find((c) => c.joueurs.includes(moiId))
  if (!mien) return PHRASES.public
  if (cotesDe(resultat).nul) return PHRASES.nul
  return mien.rang === 1 ? PHRASES.gagne : PHRASES.perdu
}
export const phrasesMarque = (perf, moiId) => (perf.joueur_id === moiId ? PHRASES.mienne : PHRASES.autre)

/** Mes dernières phrases écrites à la main dans ce groupe, à réutiliser. mots : du plus récent au plus ancien. */
export function mesPhrases(mots, userId, prets, max = 140, nb = 4) {
  const toutes = new Set([...prets, ...Object.values(PHRASES).flat()])
  return [...new Set(mots.filter((m) => m.auteur === userId && m.texte.length <= max && !toutes.has(m.texte)).map((m) => m.texte))].slice(0, nb)
}
