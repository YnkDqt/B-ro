// Les années d'un jeu : qui a gagné quand, même sans le reste du classement. Pur et testé.
import { surUneSaison } from '../jeux/catalogue.js'

const deux = (n) => String(n % 100).padStart(2, '0')
/** 2026 → « 26/27 ». */
export const nomSaison = (annee) => `${deux(annee)}/${deux(annee + 1)}`
/** La saison de foot d'une date, d'août à juillet : mai 2027 → 2026. */
export const saisonDe = (date) => date.getFullYear() - (date.getMonth() < 7 ? 1 : 0)

/** L'année d'avant : « 25/26 » → « 24/25 », « 2024 » → « 2023 » ; null pour un nom libre. */
export function anneeAvant(nom) {
  const saison = /^(\d\d)\/\d\d$/.exec(nom)
  if (saison) return nomSaison(Number(saison[1]) + 99)
  return /^\d{4}$/.test(nom) ? String(Number(nom) - 1) : null
}
/** Pour enchaîner : l'année d'avant qui n'est pas encore notée, ou null. */
export function avantLibre(nom, noms) {
  const avant = anneeAvant(nom)
  return avant && noms.includes(avant) ? avantLibre(avant, noms) : avant
}
/** Le nom à proposer : juste avant la plus ancienne des années notées, sinon la dernière finie. enSaison : « 25/26 » plutôt que « 2026 ». */
export function anneeAProposer(noms, enSaison, maintenant = new Date()) {
  // Une saison « 99/00 » est plus ancienne que « 00/01 » : on compare par écart à aujourd'hui.
  const recul = (nom) => (/^\d{4}$/.test(nom) ? maintenant.getFullYear() - Number(nom) : (maintenant.getFullYear() - Number(nom.slice(0, 2)) + 100) % 100)
  const connus = noms.filter((n) => anneeAvant(n) && n.includes('/') === enSaison).sort((a, b) => recul(b) - recul(a))
  return connus.length ? anneeAvant(connus[0]) : enSaison ? nomSaison(saisonDe(maintenant) - 1) : String(maintenant.getFullYear() - 1)
}

/** Les années d'un jeu, la plus récente d'abord : celles notées à la main, les saisons finies par un match, et les autres classements finaux confirmés d'un jeu qui dure une saison. */
export function anneesDuJeu(annees, resultats, jeu, saisons = []) {
  const notees = annees.filter((a) => a.discipline_id === jeu.id)
  const finies = saisons.filter((s) => s.discipline_id === jeu.id && s.resultat)
  const libres = surUneSaison(jeu) ? resultats.filter((r) => r.discipline_id === jeu.id && !finies.some((s) => s.resultat.id === r.id)) : []
  const jouees = [...finies.map((s) => ({ ...s.resultat, nom: s.nom })), ...libres].filter((r) => r.statut === 'confirme').map((r) => ({
    id: r.id, nom: r.nom ?? nomSaison(saisonDe(new Date(r.joue_le))), match: true,
    places: r.camps.flatMap((c) => c.camp_joueurs.map((j) => ({ joueur: j.joueur_id, rang: c.rang }))).sort((a, b) => a.rang - b.rang),
  }))
  return [...notees, ...jouees.filter((j, i) => ![...notees, ...jouees.slice(0, i)].some((a) => a.nom === j.nom))].sort((a, b) => (a.nom < b.nom ? 1 : -1))
}

export const gagnants = (annee) => annee.places.filter((p) => p.rang === 1).map((p) => p.joueur)

/** La suite du classement en une phrase : « Puis Léo et Karim », ou « Avec Léo et Karim » si on ne connaît que le champion. nom(id), liste(noms). */
export function suite(annee, nom, liste) {
  const autres = annee.places.filter((p) => p.rang !== 1)
  const connus = autres.filter((p) => p.rang)
  const inconnus = autres.filter((p) => !p.rang)
  return [connus.length && `Puis ${connus.map((p) => `${nom(p.joueur)} (${p.rang}e)`).join(', ')}`, inconnus.length && `Avec ${liste(inconnus.map((p) => nom(p.joueur)))}`].filter(Boolean).join('. ')
}

/** Qui a gagné quoi, le plus titré d'abord. lignes : [{ nom, gagnants }], de la plus récente à la plus ancienne. */
export function champions(lignes) {
  const par = new Map()
  for (const l of lignes) for (const j of l.gagnants) par.set(j, [...(par.get(j) ?? []), l.nom])
  return [...par].map(([joueur, annees]) => ({ joueur, annees })).sort((a, b) => b.annees.length - a.annees.length)
}

/** Le plus titré (plusieurs à égalité) et le tenant du titre, ou null si personne n'a encore gagné. lignes : comme pour champions. */
export function regne(lignes) {
  const gagnees = lignes.filter((l) => l.gagnants.length)
  if (!gagnees.length) return null
  const tous = champions(gagnees)
  const titres = tous[0].annees.length
  return { rois: tous.filter((c) => c.annees.length === titres).map((c) => c.joueur), titres, annees: gagnees.length, tenant: gagnees[0] }
}
