// Les jeux que l'app connaît : nom, famille, compteurs, règles. Pur et testé.
import { cleNom } from '../records/catalogue.js'
import { COMPTEURS, COMPTEURS_LIBRES } from './compteurs.js'
import { REGLES } from './regles.js'

const jeu = (cle, nom, famille, alias = []) => ({ cle, nom, famille, noms: [nom, ...alias].map(cleNom), compteurs: COMPTEURS[cle] ?? [], ...REGLES[cle] })
export const JEUX = [
  jeu('flechettes', 'Fléchettes', 'Au bar', ['darts', '501', '301', 'cricket']),
  jeu('babyfoot', 'Babyfoot', 'Au bar', ['baby', 'baby-foot', 'baby foot']),
  jeu('billard', 'Billard', 'Au bar', ['blackball', '8 pool', 'billard anglais']),
  jeu('bowling', 'Bowling', 'Au bar'),
  jeu('petanque', 'Pétanque', 'Dehors', ['boules']),
  jeu('molkky', 'Mölkky', 'Dehors', ['molky', 'mollky']),
  jeu('minigolf', 'Mini-golf', 'Dehors', ['minigolf', 'mini golf']),
  jeu('pingpong', 'Ping-pong', 'Raquettes', ['ping pong', 'pingpong', 'tennis de table']),
  jeu('badminton', 'Badminton', 'Raquettes', ['bad']),
  jeu('tennis', 'Tennis', 'Raquettes'),
  jeu('padel', 'Padel', 'Raquettes'),
  jeu('belote', 'Belote', 'Cartes et société', ['coinche', 'contree', 'belote coinchee']),
  jeu('tarot', 'Tarot', 'Cartes et société'),
  jeu('uno', 'Uno', 'Cartes et société'),
  jeu('skyjo', 'Skyjo', 'Cartes et société'),
  jeu('sixquiprend', '6 qui prend', 'Cartes et société', ['six qui prend']),
  jeu('yams', 'Yams', 'Cartes et société', ['yahtzee', 'yam', 'yam\'s']),
  jeu('monopoly', 'Monopoly', 'Cartes et société'),
  jeu('mariokart', 'Mario Kart', 'Console', ['mk8', 'mario kart 8']),
  jeu('foot', 'Foot sur console', 'Console', ['fifa', 'fc', 'pes', 'ea fc', 'ea sports fc']),
]

/** Les thèmes de la bibliothèque, dans l'ordre, et leur couleur (une clé de ui/couleurs.js). « Autres » : les jeux écrits par le groupe. */
export const THEMES = [
  { nom: 'Cartes et société', couleur: 'violet' }, { nom: 'Au bar', couleur: 'jaune' }, { nom: 'Dehors', couleur: 'vert' },
  { nom: 'Raquettes', couleur: 'bleu' }, { nom: 'Console', couleur: 'rose' }, { nom: 'Autres', couleur: 'turquoise' },
]

/** Jeux rangés par thème, ceux du groupe d'abord : [{ nom, couleur, jeux }], sans thème vide. */
export const parTheme = (jeux) => THEMES.map((t) => ({ ...t, jeux: jeux.filter((j) => (modeleDe(j)?.famille ?? 'Autres') === t.nom) })).filter((t) => t.jeux.length)

/** Fiche de l'app pour un jeu du groupe (même renommé, grâce à modele), ou null. */
export const modeleDe = (discipline) =>
  JEUX.find((j) => (discipline.modele ? j.cle === discipline.modele : j.noms.includes(cleNom(discipline.nom)))) ?? null

export const compteursDe = (modele) => [...(modele?.compteurs ?? []), ...COMPTEURS_LIBRES.filter((c) => !modele?.compteurs.length || c.moteur !== modele.compteurs[0].moteur)]

/** Jeux du groupe (dernier joué d'abord), puis ceux que l'app connaît et que le groupe n'a pas encore. idee : pas encore en base. */
export function tousLesJeux(disciplines, resultats) {
  const dernier = (id) => resultats.find((r) => r.discipline_id === id)?.joue_le ?? ''
  const matchs = disciplines.filter((d) => d.mode === 'match')
  const connus = new Set(matchs.map((d) => modeleDe(d)?.cle))
  const pris = new Set(disciplines.map((d) => cleNom(d.nom)))
  return [
    ...matchs.filter((d) => !d.archivee)
      .sort((a, b) => (dernier(a.id) === dernier(b.id) ? a.nom.localeCompare(b.nom, 'fr') : dernier(a.id) < dernier(b.id) ? 1 : -1)),
    ...JEUX.filter((j) => !connus.has(j.cle) && !pris.has(cleNom(j.nom))).map((j) => ({ id: `idee:${j.cle}`, nom: j.nom, modele: j.cle, idee: true })),
  ]
}

/** Jeux correspondant à une recherche : nom, autres noms, famille. */
export function chercherJeux(jeux, texte) {
  const t = cleNom(texte)
  return jeux.filter((j) => { const m = modeleDe(j); return [j.nom, ...(m?.noms ?? []), m?.famille ?? ''].some((n) => cleNom(n).includes(t)) })
}
