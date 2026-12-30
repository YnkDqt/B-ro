// Jeux où l'on marque point par point entre deux camps : ping-pong, badminton, babyfoot, pétanque, billard…
// et le comptage du tennis et du padel. Purs et testés. Coup : { c: camp qui marque, n: points (1 par défaut) }.
import { copie } from './outils.js'

/** Options : cible (0 = sans limite), ecart, plafond, manches gagnantes, service ('2' : tous les 2 points, 'gagnant'), changement (score du dernier set). */
export const echanges = {
  creer: () => ({ points: [0, 0], manches: [0, 0], sets: [], ouvreur: 0, tour: null, service: 0, fini: false, note: null }),
  jouer(etat, { c, n = 1 }, { cible = 0, ecart = 1, plafond = 0, manches = 1, service = null, changement = 0 }) {
    const e = copie(etat)
    const avant = Math.max(...e.points)
    e.note = null
    e.points[c] += n
    const [moi, lui] = [e.points[c], e.points[1 - c]]
    if (plafond && moi > plafond) e.points[c] = plafond
    const gagne = cible > 0 && moi >= cible && (moi - lui >= ecart || (plafond > 0 && moi >= plafond))
    if (gagne) {
      e.manches[c] += 1
      e.sets.push([...e.points])
      e.fini = e.manches[c] >= manches
      if (e.fini) return e
      e.points = [0, 0]
      e.ouvreur = service === 'gagnant' ? c : 1 - e.ouvreur
      e.service = e.ouvreur
      e.note = 'Manche gagnée. On change de côté.'
      return e
    }
    const total = moi + lui
    if (service === '2') {
      const tours = Math.min(...e.points) >= cible - 1 ? total : Math.floor(total / 2)
      e.service = (e.ouvreur + tours) % 2
    } else if (service === 'gagnant') e.service = c
    const derniere = manches > 1 && e.manches[0] + e.manches[1] === 2 * manches - 2
    if (changement && derniere && avant < changement && moi === changement) e.note = 'Changez de côté.'
    return e
  },
  cles: (e) => [0, 1].map((i) => [e.manches[i], e.fini ? 0 : e.points[i]]),
  scores: (e, { manches = 1 }) => (manches > 1 ? e.manches : e.fini ? e.sets[0] : e.points),
}

const MOTS = ['0', '15', '30', '40']

/** Options : manches (sets gagnants), egalite : 'avantage' ou 'or' (point décisif à 40 partout). */
export const tennis = {
  creer: () => ({ points: [0, 0], jeux: [0, 0], manches: [0, 0], sets: [], ouvreur: 0, service: 0, tour: null, decisif: false, fini: false, note: null }),
  jouer(etat, { c }, { manches = 2, egalite = 'avantage' }) {
    const e = copie(etat)
    e.note = null
    e.points[c] += 1
    const [moi, lui] = [e.points[c], e.points[1 - c]]
    const jeu = e.decisif ? moi >= 7 && moi - lui >= 2 : moi >= 4 && (moi - lui >= 2 || egalite === 'or')
    if (!jeu) {
      if (e.decisif) {
        e.service = (e.ouvreur + Math.floor((moi + lui + 1) / 2)) % 2
        if ((moi + lui) % 6 === 0) e.note = 'Changez de côté.'
      }
      return e
    }
    e.jeux[c] += 1
    e.points = [0, 0]
    e.ouvreur = 1 - e.ouvreur
    e.service = e.ouvreur
    const [jm, jl] = [e.jeux[c], e.jeux[1 - c]]
    if (e.decisif || (jm >= 6 && jm - jl >= 2)) {
      e.manches[c] += 1
      e.sets.push([...e.jeux])
      e.fini = e.manches[c] >= manches
      if (!e.fini) { e.note = 'Set gagné.'; e.jeux = [0, 0]; e.decisif = false }
      return e
    }
    e.decisif = jm === 6 && jl === 6
    if (e.decisif) e.note = 'Jeu décisif : premier à 7, deux points d’écart.'
    else if ((jm + jl) % 2 === 1) e.note = 'Changez de côté.'
    return e
  },
  cles: (e) => [0, 1].map((i) => [e.manches[i], e.fini ? 0 : e.jeux[i], e.fini ? 0 : e.points[i]]),
  scores: (e) => e.manches,
}

/** Points d'un jeu de tennis tels qu'on les annonce. */
export function annoncer(e) {
  if (e.decisif) return e.points.map(String)
  const [a, b] = e.points
  if (a >= 3 && b >= 3) return a === b ? ['40', '40'] : a > b ? ['Av.', '40'] : ['40', 'Av.']
  return [MOTS[a], MOTS[b]]
}
