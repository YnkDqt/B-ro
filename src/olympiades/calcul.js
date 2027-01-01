// Une olympiade : points de chaque épreuve, classement individuel, des équipes, et Coupe de l'année. Pur et testé.
import { campsDe } from '../resultats/regles.js'

/** Points du 1er, du 2e… Au-delà, 1 point pour avoir participé. Absent : 0. */
export const BAREME = [10, 6, 4, 3, 2]
export const pointsPour = (rang, double = false) => (BAREME[rang - 1] ?? 1) * (double ? 2 : 1)

export const GENRES = [{ id: 'seul', nom: 'Chacun pour soi' }, { id: 'equipes', nom: 'Équipes fixes' }, { id: 'melange', nom: 'Équipes du moment' }]

/** Les camps d'une épreuve notée, [{ joueurs, rang, score }], ou null. Un match à confirmer compte déjà ; effacé ou « à revoir », non. */
export function campsEpreuve({ classement, resultat }) {
  if (classement) return classement
  return resultat && ['confirme', 'en_attente'].includes(resultat.statut) ? campsDe(resultat) : null
}

/** Trie du plus fort au plus faible et donne les rangs ; à égalité de points, le plus d'épreuves gagnées. */
function classer(lignes) {
  const devant = (a, b) => b.points - a.points || b.victoires - a.victoires
  return [...lignes].sort(devant).map((l) => ({ ...l, rang: 1 + lignes.filter((x) => devant(l, x) > 0).length }))
}
const arrondi = (n) => Math.round(n * 10) / 10

/**
 * → { total, notees, anime : { épreuve : points de qui l'animait }, individuel : [{ joueur, points, victoires, rang }], equipes : [{ nom, joueurs, points, victoires, rang }] }
 * En équipe, chacun gagne les points de son camp. Une équipe fixe gagne, à chaque épreuve, la moyenne de ses membres qui y ont participé :
 * épreuve seul ou en équipes, petite ou grande équipe, ça pèse pareil.
 * Qui anime une épreuve ne la joue pas : il y gagne sa moyenne des épreuves jouées (à défaut, celle des joueurs de l'épreuve). Ni puni, ni avantagé.
 */
export function etatOlympiade({ participants, equipes, epreuves }) {
  const notes = epreuves.filter(campsEpreuve)
  const gains = notes.map((e) => new Map(campsEpreuve(e).flatMap((c) => c.joueurs.map((id) => [id, { points: pointsPour(c.rang, e.compte_double), gagne: c.rang === 1 }]))))
  const poids = (e) => (e.compte_double ? 2 : 1)
  const parEpreuve = (paires) => paires.reduce((s, [e, points]) => s + points / poids(e), 0) / paires.length
  const anime = {}
  gains.forEach((g, i) => {
    const qui = notes[i].animateur
    if (!qui || g.has(qui)) return
    const jouees = gains.flatMap((x, k) => (x.has(qui) ? [[notes[k], x.get(qui).points]] : []))
    anime[notes[i].id] = arrondi(poids(notes[i]) * parEpreuve(jouees.length ? jouees : [...g.values()].map((x) => [notes[i], x.points])))
  })
  const pourAnimer = (joueur) => notes.reduce((s, e) => s + (e.animateur === joueur ? anime[e.id] ?? 0 : 0), 0)
  const joueurs = [...new Set([...participants, ...gains.flatMap((g) => [...g.keys()])])]
  const somme = (fn) => gains.reduce((s, g) => s + fn(g), 0)
  const moyenne = (ids, g) => {
    const la = ids.filter((id) => g.has(id))
    const e = notes[gains.indexOf(g)]
    return la.length ? la.reduce((s, id) => s + g.get(id).points, 0) / la.length : ids.includes(e.animateur) ? anime[e.id] ?? 0 : 0
  }
  return {
    total: epreuves.length, notees: gains.length, anime,
    individuel: classer(joueurs.map((joueur) => ({ joueur, points: arrondi(somme((g) => g.get(joueur)?.points ?? 0) + pourAnimer(joueur)), victoires: somme((g) => (g.get(joueur)?.gagne ? 1 : 0)) }))),
    equipes: classer(equipes.map((q) => ({ ...q, points: arrondi(somme((g) => moyenne(q.joueurs, g))), victoires: somme((g) => (q.joueurs.some((id) => g.get(id)?.gagne) ? 1 : 0)) }))),
  }
}

/** Les premiers, ou [] tant que rien n'est noté. */
export const premiers = (lignes) => (lignes.some((l) => l.points > 0) ? lignes.filter((l) => l.rang === 1) : [])

/** La Coupe de l'année : les points individuels de toutes les olympiades commencées cette année-là. → [{ joueur, points, victoires, nb, rang }] */
export function coupe(olympiades, annee) {
  const totaux = new Map()
  for (const o of olympiades.filter((x) => Number(x.debut.slice(0, 4)) === annee)) {
    for (const l of etatOlympiade(o).individuel.filter((x) => x.points > 0)) {
      const t = totaux.get(l.joueur) ?? { joueur: l.joueur, points: 0, victoires: 0, nb: 0 }
      totaux.set(l.joueur, { ...t, points: arrondi(t.points + l.points), victoires: t.victoires + l.victoires, nb: t.nb + 1 })
    }
  }
  return classer([...totaux.values()])
}

const SEMAINE = 7
/** Pas terminées, la plus proche d'abord. bientot : seulement celles qui commencent dans la semaine, ou déjà commencées. aujourdhui : « 2027-02-05 ». */
export function aVenir(olympiades, { bientot = false, aujourdhui }) {
  const limite = new Date(`${aujourdhui}T12:00:00Z`)
  limite.setUTCDate(limite.getUTCDate() + SEMAINE)
  return olympiades.filter((o) => !o.close_le && (!bientot || o.debut <= limite.toISOString().slice(0, 10))).sort((a, b) => (a.debut < b.debut ? -1 : 1))
}

/** « Le 6 février », « Du 5 au 7 février », « Du 30 janvier au 1 février ». */
export function periode({ debut, fin }) {
  const dire = (jour, mois = true) => new Date(`${jour}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', ...(mois && { month: 'long' }) }).replace(/^1(?!\d)/, '1er')
  return debut === fin ? `Le ${dire(debut)}` : `Du ${dire(debut, debut.slice(0, 7) !== fin.slice(0, 7))} au ${dire(fin)}`
}

/** Message si l'olympiade ne peut pas partir, sinon null. equipes : [] sans équipes fixes. */
export function erreurOlympiade({ nom, debut, fin, participants, equipes }) {
  if (nom.trim().length < 2) return 'Donne-lui un nom.'
  if (!debut || !fin) return 'Choisis les dates.'
  if (fin < debut) return 'La fin vient après le début.'
  if (participants.length < 2) return 'Il faut au moins 2 participants.'
  if (equipes.some((e) => !e.joueurs.length)) return 'Chaque équipe a besoin d’au moins une personne.'
  if (equipes.some((e) => e.joueurs.length > 10)) return '10 personnes par équipe au plus.'
  if (equipes.some((e) => !e.nom.trim())) return 'Donne un nom à chaque équipe.'
  return null
}
