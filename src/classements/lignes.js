// Lignes de classement prêtes à afficher : rang (ex æquo permis), valeur, largeur de la barre. Pur et testé.
import { texteDelta } from './elo.js'

/** Barres de 46 % (dernier) à 74 % (premier). tri : lignes triées, avec valeur. */
function barres(tri) {
  const haut = tri[0]?.valeur
  const bas = tri[tri.length - 1]?.valeur
  return tri.map((l) => ({ ...l, largeur: haut === bas ? 74 : 46 + 28 * (l.valeur - bas) / (haut - bas) }))
}

/** lignes : [{ joueur_id, valeur }]. */
function classer(lignes, texte) {
  const tri = lignes.map((l) => ({ ...l, valeur: Math.round(Number(l.valeur)) })).sort((a, b) => b.valeur - a.valeur)
  return barres(tri.map((l) => ({ ...l, rang: 1 + tri.filter((x) => x.valeur > l.valeur).length, texte: texte(l.valeur) })))
}

/** Classement d'une olympiade ou de la Coupe, déjà trié (src/olympiades/calcul.js) ; une équipe garde son nom et prend la couleur de son premier membre. */
export const lignesPoints = (lignes) => barres(lignes.map((l) => ({
  joueur_id: l.joueur ?? l.joueurs[0], nom: l.nom, rang: l.rang, valeur: l.points, texte: l.points.toLocaleString('fr-FR'),
})))

export const lignesElo = (elo, disciplineId) => classer(
  elo.filter((e) => e.discipline_id === disciplineId).map((e) => ({ joueur_id: e.joueur_id, valeur: e.valeur })), String)

export const lignesSaison = (saison) => classer(
  saison.filter((s) => s.classe).map((s) => ({ joueur_id: s.joueur_id, valeur: s.total, bonus: Math.round(Number(s.bonus)) })), texteDelta)

const NB_COURBES = 6

/** La saison jour après jour : [{ joueur_id, points }], les premiers et moi. deltas et atteints : points gagnés en match et avec les objectifs ; l'arrivée est toujours le total calculé en base. */
export function courbesSaison({ saison, deltas, atteints, moiId, debut, maintenant = new Date() }) {
  const lignes = lignesSaison(saison)
  const depart = new Date(`${debut}T00:00:00`).getTime()
  const jour = (date) => new Date(date).setHours(12, 0, 0, 0)
  return lignes.filter((l, i) => i < NB_COURBES || l.joueur_id === moiId).map(({ joueur_id }) => {
    const gains = [...deltas.map((d) => ({ ...d, x: jour(d.joue_le), y: Number(d.delta) })), ...atteints.map((a) => ({ ...a, x: jour(a.realise_le), y: Number(a.points) }))]
      .filter((g) => g.joueur_id === joueur_id).sort((a, b) => a.x - b.x)
    let total = Number(saison.find((s) => s.joueur_id === joueur_id).total) - gains.reduce((s, g) => s + g.y, 0)
    const parJour = new Map([[depart, total]])
    for (const g of gains) parJour.set(g.x, total += g.y)
    parJour.set(Math.max(maintenant.getTime(), ...parJour.keys()), total)
    return { joueur_id, points: [...parJour].map(([x, y]) => ({ x, y })) }
  })
}

export const lignesRecords = (parJoueur) => classer(parJoueur.map((p) => ({ joueur_id: p.joueur_id, valeur: p.nb })), String)

/** Où j'en suis, en une phrase. nom : identifiant → nom. */
export function phrasePlace(lignes, moiId, nom) {
  const moi = lignes.find((l) => l.joueur_id === moiId)
  if (!moi) return 'Tu n’es pas encore dans ce classement.'
  if (moi.rang === 1) return lignes.length > 1 ? 'Tu es devant. Tout le monde te vise.' : 'Tu es devant. Il manque des adversaires.'
  const devant = [...lignes].reverse().find((l) => l.valeur > moi.valeur)
  const ecart = devant.valeur - moi.valeur + 1
  return `Il te manque ${ecart} point${ecart > 1 ? 's' : ''} pour passer devant ${nom(devant.joueur_id)}.`
}
