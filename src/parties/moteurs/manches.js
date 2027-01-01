// Jeux où l'on note des points à chaque manche ou chaque donne. Purs et testés.
import { copie } from './outils.js'

const somme = (t) => t.reduce((a, b) => a + b, 0)

/** Skyjo : celui qui a fermé double ses points s'ils sont positifs et qu'il n'a pas, seul, le plus petit total. */
export function pointsSkyjo({ pts, ferme }) {
  return pts.map((p, i) => (i === ferme && p > 0 && pts.some((q, k) => k !== i && q <= p) ? p * 2 : p))
}

/** Uno : celui qui a posé toutes ses cartes (0) prend la somme de ce qui reste aux autres. */
export const pointsUno = ({ pts, ferme }) => pts.map((_, i) => (i === ferme ? somme(pts.filter((__, k) => k !== ferme)) : 0))

/**
 * Belote classique. preneur : camp 0 ou 1 ; points : ce que le preneur a fait, dix de der compris (0 à 162) ;
 * capot : camp qui a fait tous les plis, ou null ; belote : camp qui a roi et dame d'atout, ou null.
 * enJeu : points d'un litige précédent, pris par le gagnant de la donne.
 */
export function pointsBelote({ preneur, points, capot = null, belote = null }, enJeu = 0) {
  const total = [0, 0]
  const def = 1 - preneur
  total[preneur] = capot === preneur ? 252 : capot === def ? 0 : points
  total[def] = capot === def ? 252 : capot === preneur ? 0 : 162 - points
  const faits = [...total]
  if (belote !== null) faits[belote] += 20
  if (faits[preneur] === faits[def]) {
    const garde = belote === preneur ? 20 : 0
    return { pts: preneur === 0 ? [garde, faits[1]] : [faits[0], garde], enJeu: enJeu + faits[preneur] - garde, mot: 'Litige' }
  }
  if (faits[preneur] > faits[def]) { faits[preneur] += enJeu; return { pts: faits, enJeu: 0, mot: capot === null ? 'Contrat fait' : 'Capot' } }
  const dedans = [0, 0]
  dedans[def] = (capot === def ? 252 : 162) + enJeu
  if (belote !== null) dedans[belote] += 20
  return { pts: dedans, enJeu: 0, mot: 'Dedans' }
}

export const CONTRATS = [{ id: '1', nom: 'Petite' }, { id: '2', nom: 'Garde' }, { id: '4', nom: 'Garde sans' }, { id: '6', nom: 'Garde contre' }]
const REQUIS = [56, 51, 41, 36]

/**
 * Tarot, barème de la Fédération. contrat : multiplicateur ; bouts : 0 à 3 ; points : ceux de l'attaque ;
 * petit : 'attaque', 'defense' ou null ; poignee : 0, 20, 30 ou 40 ; chelem : 0, 400, 200 ou -200 ; appele : à 5, ou null (seul).
 */
export function pointsTarot({ preneur, appele = null, contrat, bouts, points, petit = null, poignee = 0, chelem = 0 }, nb) {
  const ecart = points - REQUIS[bouts]
  const signe = ecart >= 0 ? 1 : -1
  const fin = petit === 'attaque' ? 10 : petit === 'defense' ? -10 : 0
  const x = ((25 + Math.abs(ecart)) * signe + fin) * contrat + signe * poignee + chelem
  const seul = nb < 5 || appele === null || appele === preneur
  const pts = Array.from({ length: nb }, (_, i) => {
    if (i === preneur) return seul ? (nb - 1) * x : 2 * x
    return !seul && i === appele ? x : -x
  })
  return { pts, mot: `${CONTRATS.find((c) => Number(c.id) === contrat)?.nom} ${ecart >= 0 ? 'faite' : 'chutée'} de ${Math.abs(ecart)}` }
}

/**
 * Options : sens ('max' ou 'min' gagne), cible (0 = on s'arrête quand on veut), strict (il faut dépasser la cible),
 * tours (nombre de manches), calcul ('skyjo', 'uno', 'belote', 'tarot', ou rien : les points saisis tels quels),
 * lignes (le nom de chaque manche, pour un décompte de fin de partie).
 */
export const manches = {
  creer: (_, nb) => ({ totaux: Array(nb).fill(0), lignes: [], enJeu: 0, tour: null, fini: false }),
  jouer(etat, coup, { cible = 0, strict = false, tours = 0, calcul = null }) {
    const e = copie(etat)
    const nb = e.totaux.length
    let r = { pts: coup.pts }
    if (calcul === 'skyjo') r = { pts: pointsSkyjo(coup) }
    if (calcul === 'uno') r = { pts: pointsUno(coup) }
    if (calcul === 'belote') { r = pointsBelote(coup, e.enJeu); e.enJeu = r.enJeu }
    if (calcul === 'tarot') r = pointsTarot(coup, nb)
    e.lignes.push({ pts: r.pts, mot: r.mot ?? null })
    e.totaux = e.totaux.map((t, i) => t + r.pts[i])
    const haut = Math.max(...e.totaux)
    e.fini = (cible > 0 && (strict ? haut > cible : haut >= cible)) || (tours > 0 && e.lignes.length >= tours)
    // À la belote, deux équipes à égalité au-dessus de la cible rejouent une donne.
    if (calcul === 'belote' && e.totaux[0] === e.totaux[1]) e.fini = false
    return e
  },
  cles: (e, { sens = 'max' }) => e.totaux.map((t) => [sens === 'min' ? -t : t]),
  scores: (e) => e.totaux,
}
