// Pronos foot : remplir, classer, raconter. Les points viennent de la base (29_pronos.sql). Pur et testé.
import { simplifier } from '../concours/calcul.js'

export const NB_HAUT = 8
export const NB_BAS = 4
export const CRACKS = ['Meilleur buteur', 'Meilleur passeur', 'Meilleur joueur', 'Meilleur entraîneur']
export const BONUS = [{ id: 1, nom: 'Sans bonus' }, { id: 4, nom: 'Gros coup x4' }, { id: 2, nom: 'Plat du pied x2' }]
export const CASES = NB_HAUT + NB_BAS + 6 + CRACKS.length

export const PRONO_VIDE = { haut: Array(NB_HAUT).fill(''), bas: Array(NB_BAS).fill(''), visions: Array.from({ length: 6 }, () => ({ texte: '', bonus: 1 })), cracks: Array(CRACKS.length).fill('') }
export const casesRemplies = (p) => [...p.haut, ...p.bas, ...p.cracks, ...p.visions.map((v) => v.texte)].filter((x) => x.trim()).length

/** Toucher une équipe : elle prend la première place libre ; déjà placée, elle la rend. */
export function poser(choix, equipe) {
  const i = choix.indexOf(equipe) >= 0 ? choix.indexOf(equipe) : choix.indexOf('')
  return choix.map((c, k) => (k === i ? (c === equipe ? '' : equipe) : c))
}
/** Échanger une place avec celle du dessus. */
export const monter = (choix, i) => choix.map((c, k) => (k === i ? choix[i - 1] : k === i - 1 ? choix[i] : c))
/** Un bonus sur une vision ; chaque bonus ne sert qu'une fois par championnat. */
export const mettreBonus = (visions, i, bonus) => visions.map((v, k) => (k === i ? { ...v, bonus } : bonus > 1 && v.bonus === bonus ? { ...v, bonus: 1 } : v))

/** « ouverte » : on remplit ; « suivie » : tout est révélé ; « finie ». */
export const etatSaison = (s, maintenant = new Date()) => (s.fini_le ? 'finie' : new Date(s.limite) > maintenant ? 'ouverte' : 'suivie')

/** Palmarès → lignes avec rang : championnats gagnés, puis points. Égalité parfaite : même rang. */
export function rangs(palmares) {
  const devant = (a, b) => b.titres - a.titres || b.points - a.points
  const tri = [...palmares].sort(devant)
  return tri.map((l) => ({ ...l, rang: 1 + tri.filter((x) => devant(x, l) < 0).length }))
}
/** Saisie d'une année passée : vide ou « 0 » valent zéro, virgule ou point. null si un nombre est illisible. */
export function lirePalmares(lignes) {
  const nombre = (t) => Number(t.replace(/\s/g, '').replace(',', '.'))
  const lues = lignes.map((l) => ({ joueur: l.joueur, titres: nombre(l.titres), points: nombre(l.points) }))
  return lues.every((l) => Number.isInteger(l.titres) && l.titres >= 0 && Number.isFinite(l.points) && l.points >= 0) ? lues : null
}
/** Les vainqueurs d'une saison finie ; personne si tout est à zéro. */
export const vainqueurs = (s) => (s.fini_le ? rangs(s.palmares).filter((l) => l.rang === 1 && l.titres + l.points > 0).map((l) => l.joueur) : [])

/** Qui a gagné quoi : [{ joueur, annees: ['24/25', '22/23'] }], le plus titré d'abord. */
export function champions(saisons) {
  const par = new Map()
  for (const s of [...saisons].sort((a, b) => (a.nom < b.nom ? 1 : -1))) for (const j of vainqueurs(s)) par.set(j, [...(par.get(j) ?? []), s.nom])
  return [...par].map(([joueur, annees]) => ({ joueur, annees })).sort((a, b) => b.annees.length - a.annees.length)
}

/** Un championnat, du plus de points au moins ; qui n'a rien rempli a zéro. */
export function classementChampionnat(championnat, joueurs) {
  const total = (j) => championnat.pronos.find((p) => p.joueur === j)?.points?.total ?? 0
  return joueurs.map((joueur) => ({ joueur, points: total(joueur), rang: 1 + joueurs.filter((x) => total(x) > total(joueur)).length })).sort((a, b) => b.points - a.points)
}

/** Un verdict ; pour un crack, ceux qui ont écrit le même nom ont le même. cle : « v0 », « c2 ». juste null : effacer. */
export function verdict(pronos, joueur, cle, juste) {
  const nom = (p) => simplifier(p?.cracks[Number(cle[1])])
  const vise = cle[0] === 'c' && nom(pronos.find((p) => p.joueur === joueur))
  return Object.fromEntries((vise ? pronos.filter((p) => nom(p) === vise).map((p) => p.joueur) : [joueur]).map((j) => [j, { [cle]: juste }]))
}

const deux = (n) => String(n % 100).padStart(2, '0')
/** La prochaine saison : fin du mercato d'été, 2 septembre à 20 h, et son nom. */
export function saisonSuivante(maintenant = new Date()) {
  const fin = (annee) => new Date(annee, 8, 2, 20)
  const limite = fin(maintenant.getFullYear() + (maintenant < fin(maintenant.getFullYear()) ? 0 : 1))
  return { limite, nom: `${deux(limite.getFullYear())}/${deux(limite.getFullYear() + 1)}` }
}
/** La saison juste avant la plus ancienne notée, ou la dernière finie : « 25/26 » → « 24/25 ». */
export function saisonPassee(saisons, maintenant = new Date()) {
  const annees = saisons.filter((s) => !s.limite).map((s) => /^(\d\d)\/\d\d$/.exec(s.nom)?.[1]).filter(Boolean).map(Number)
  const annee = annees.length ? Math.min(...annees) + 99 : maintenant.getFullYear() - (maintenant.getMonth() > 5 ? 1 : 2)
  return `${deux(annee)}/${deux(annee + 1)}`
}

/** Une équipe par ligne, sans doublon. */
export const lireEquipes = (texte) => [...new Set(texte.split('\n').map((l) => l.trim().slice(0, 30)).filter(Boolean))]
/** Date → valeur d'un champ date et heure, heure locale. */
export function champDate(date) {
  const d = new Date(date)
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
/** « 2 septembre à 20:00 ». */
export const quand = (date) => `${new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(new Date(date).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }).replace(/^1 /, '1er ')} à ${new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
export const pluriel = (n, mot) => `${n.toLocaleString('fr-FR')} ${mot}${n >= 2 ? 's' : ''}`
