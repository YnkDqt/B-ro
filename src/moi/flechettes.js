// L'historique d'une personne aux fléchettes (501, 301), tiré des parties comptées en direct. Pur et testé.
import { volees } from '../parties/deroule.js'

const parTour = (points, fleches) => (points / fleches) * 3

/** Mes tours dans une partie : [{ points, fleches, fin }]. En équipe, on lance chacun son tour : seuls les miens comptent. fin : vrai si ce tour a gagné la manche. */
function miens(partie, ids) {
  const camp = partie.camps.findIndex((c) => c.some((id) => ids.has(id)))
  if (camp < 0) return []
  const joueurs = partie.camps[camp]
  const rang = joueurs.findIndex((id) => ids.has(id))
  return volees(partie).filter((t) => t.camp === camp).filter((_, i) => i % joueurs.length === rang).map((t) => {
    const [a, b] = [t.avant.camps[camp], t.apres.camps[camp]]
    return { points: b.total - a.total, fleches: b.fleches - a.fleches, fin: b.manches > a.manches }
  }).filter((t) => t.fleches > 0)
}

const nb180 = (tours) => tours.filter((t) => t.points === 180).length
const somme = (liste, champ) => liste.reduce((s, x) => s + x[champ], 0)

/**
 * parties : [{ resultat_id, etat }] ; resultats : les matchs confirmés, seuls à compter ; ids : les identifiants de joueur de la personne (un par groupe).
 * { nb, moyenne, meilleur, cents, max, sortie, matchs } ou null. moyenne : points par tour de 3 fléchettes ; cents : tours à 100 et plus ; max : les 180 ; sortie : plus haute fin, ou null ;
 * matchs : [{ id, le, nom (« 501 »), moyenne, meilleur, max }], du plus ancien au plus récent.
 */
export function historiqueFlechettes({ parties, resultats, ids }) {
  const dates = new Map(resultats.map((r) => [r.id, r.joue_le]))
  const lus = parties.filter((p) => p.etat.moteur === 'x01' && dates.has(p.resultat_id))
    .map((p) => ({ id: p.resultat_id, le: dates.get(p.resultat_id), nom: p.etat.compteur, tours: miens(p.etat, ids) }))
    .filter((m) => m.tours.length > 0)
    .sort((x, y) => new Date(x.le) - new Date(y.le))
  if (lus.length === 0) return null
  const tours = lus.flatMap((m) => m.tours)
  const chiffres = (l) => ({ moyenne: parTour(somme(l, 'points'), somme(l, 'fleches')), meilleur: Math.max(...l.map((t) => t.points)) })
  const sorties = tours.filter((t) => t.fin).map((t) => t.points)
  return {
    nb: lus.length, ...chiffres(tours),
    cents: tours.filter((t) => t.points >= 100).length, max: nb180(tours),
    sortie: sorties.length ? Math.max(...sorties) : null,
    matchs: lus.map(({ tours: t, ...m }) => ({ ...m, ...chiffres(t), max: nb180(t) })),
  }
}
