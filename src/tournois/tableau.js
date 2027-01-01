// Un tournoi : ses matchs, son classement et son tableau, déduits des camps (dans l'ordre du tirage) et des résultats rattachés. Pur et testé.
import { campsDe } from '../resultats/regles.js'

export const FORMULES = [
  { id: 'arbre', nom: 'Tableau à élimination', texte: 'Tu perds, tu sors. Le plus rapide.', max: 16 },
  { id: 'championnat', nom: 'Championnat', texte: 'Tout le monde se rencontre. Le meilleur total gagne.', max: 10 },
  { id: 'finale', nom: 'Championnat puis finale', texte: 'Tout le monde joue, les meilleurs font un tableau.', max: 10 },
]
const VIDE = -1 // place sans personne : l'autre passe sans jouer
const TOURS = ['Finale', 'Demi-finales', 'Quarts de finale', 'Huitièmes de finale']

/** Combien passent du championnat au tableau. */
export const qualifies = (nb) => (nb >= 5 ? 4 : 2)
const nbPoule = (nb) => (nb * (nb - 1)) / 2
export const nbMatchs = (formule, nb) => (formule === 'arbre' ? nb - 1 : nbPoule(nb) + (formule === 'finale' ? qualifies(nb) - 1 : 0))

/** Places du premier tour : 1 contre le dernier, et les deux premiers ne se croisent qu'en finale. → numéros à partir de 0. */
export function ordreTetes(taille) {
  let t = [0]
  while (t.length < taille) t = t.flatMap((x) => [x, t.length * 2 - 1 - x])
  return t
}

const memes = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

/** Ce que dit le résultat rattaché à cette place, s'il oppose bien ces deux camps : { resultat, scores, gagnant, nul }. */
function jouer(cle, a, b, { camps }, resultats) {
  const m = { cle, a, b, resultat: null, scores: null, gagnant: null, nul: false }
  if (a === null || b === null) return m
  const r = resultats.find((x) => x.tournoi_match === cle && ['confirme', 'en_attente'].includes(x.statut))
  const cotes = r && campsDe(r)
  const [ca, cb] = [a, b].map((i) => cotes?.find((c) => memes(c.joueurs, camps[i])))
  if (!ca || !cb) return m
  const nul = ca.rang === cb.rang
  return { ...m, resultat: r, scores: [ca.score, cb.score], nul, gagnant: nul ? null : ca.rang < cb.rang ? a : b }
}

/** Championnat : chacun rencontre tous les autres, tour par tour. */
function poule(tournoi, resultats) {
  const nb = tournoi.camps.length
  let t = Array.from({ length: nb + (nb % 2) }, (_, i) => (i < nb ? i : VIDE))
  const matchs = []
  for (let tour = 0; tour < t.length - 1; tour++) {
    for (let i = 0; i < t.length / 2; i++) {
      const [a, b] = [t[i], t[t.length - 1 - i]]
      if (a !== VIDE && b !== VIDE) matchs.push(jouer(`p-${tour}-${i}`, a, b, tournoi, resultats))
    }
    t = [t[0], t[t.length - 1], ...t.slice(1, -1)]
  }
  return matchs
}

/** Victoire 3 points, égalité 1. Puis la différence, puis les points marqués, puis l'ordre du tirage. rang : partagé si tout est égal. */
function classer(nb, matchs) {
  const lignes = Array.from({ length: nb }, (_, camp) => {
    const siens = matchs.filter((m) => m.resultat && [m.a, m.b].includes(camp))
    const somme = (fn) => siens.reduce((s, m) => s + fn(m), 0)
    const score = (m, moi) => (m.scores.includes(null) ? 0 : m.scores[(m.a === camp) === moi ? 0 : 1])
    return { camp, joues: siens.length, gagnes: somme((m) => m.gagnant === camp), points: somme((m) => (m.nul ? 1 : m.gagnant === camp ? 3 : 0)), ecart: somme((m) => score(m, true) - score(m, false)), marques: somme((m) => score(m, true)) }
  }).sort((x, y) => y.points - x.points || y.ecart - x.ecart || y.marques - x.marques || x.camp - y.camp)
  const egal = (x, y) => x.points === y.points && x.ecart === y.ecart && x.marques === y.marques
  return lignes.map((l) => ({ ...l, rang: lignes.findIndex((x) => egal(x, l)) + 1 }))
}

/** Tableau à élimination. entrants : camps par ordre de force, null si pas encore connu. → tours, du premier à la finale. */
function arbre(entrants, tournoi, resultats) {
  let taille = 1
  while (taille < entrants.length) taille *= 2
  let places = ordreTetes(taille).map((i) => (i < entrants.length ? entrants[i] : VIDE))
  const tours = []
  for (let tour = 0; places.length > 1; tour++) {
    const suite = []
    const matchs = []
    for (let i = 0; i < places.length / 2; i++) {
      const [a, b] = [places[2 * i], places[2 * i + 1]]
      if (b === VIDE) { suite.push(a); continue }
      const m = jouer(`a-${tour}-${i}`, a, b, tournoi, resultats)
      matchs.push(m)
      suite.push(m.gagnant)
    }
    tours.push({ nom: TOURS[Math.log2(places.length) - 1], matchs })
    places = suite
  }
  return tours
}

/** L'état d'un tournoi : { poule, classement, tours, aJouer, joues, total, champions, dernier }. champions : camps vainqueurs, ou null tant que ce n'est pas fini. */
export function etatTournoi(tournoi) {
  const { formule, camps, resultats } = tournoi
  const matchsPoule = formule === 'arbre' ? [] : poule(tournoi, resultats)
  const classement = classer(camps.length, matchsPoule)
  const pouleFinie = matchsPoule.every((m) => m.resultat)
  const entrants = formule === 'arbre' ? camps.map((_, i) => i) : formule === 'finale' ? classement.slice(0, qualifies(camps.length)).map((l) => (pouleFinie ? l.camp : null)) : []
  const tours = entrants.length ? arbre(entrants, tournoi, resultats) : []
  const tous = [...matchsPoule, ...tours.flatMap((t) => t.matchs)]
  const fait = (m) => m.resultat && (m.cle[0] === 'p' || !m.nul)
  const finale = tours.at(-1)?.matchs[0]
  const champions = finale ? (finale.gagnant === null ? null : [finale.gagnant]) : pouleFinie ? classement.filter((l) => l.rang === 1).map((l) => l.camp) : null
  return {
    poule: matchsPoule, classement, tours, champions, joues: tous.filter(fait).length, total: nbMatchs(formule, camps.length),
    aJouer: tous.filter((m) => m.a !== null && m.b !== null && !fait(m)),
    dernier: tous.filter(fait).map((m) => m.resultat.joue_le).sort().at(-1) ?? null,
  }
}

/** Le match à mettre en avant : le mien d'abord, sinon le premier qui peut se jouer. */
export const prochain = (etat, camps, moiId) => etat.aJouer.find((m) => [m.a, m.b].some((i) => camps[i].includes(moiId))) ?? etat.aJouer[0] ?? null

/** Les tournois qui ne sont pas finis. */
export const tournoisEnCours = (tournois) => tournois.filter((t) => !etatTournoi(t).champions)

/** Message à afficher, ou null si le tournoi peut partir. */
export function erreurTournoi(formule, camps) {
  const { max } = FORMULES.find((f) => f.id === formule)
  if (camps.length < 3) return camps.some((c) => c.length > 1) ? 'Il faut au moins 3 équipes.' : 'Il faut être au moins 3.'
  if (camps.length <= max) return null
  return `${max} au plus pour cette formule.${formule === 'arbre' ? '' : ' Le tableau à élimination va jusqu’à 16.'}`
}
