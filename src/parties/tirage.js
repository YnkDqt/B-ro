// Tirage au sort : l'ordre, et les équipes, au hasard ou de même niveau. Pur et testé ; hasard : fonction qui rend un nombre entre 0 et 1.
import { moyenne } from '../classements/elo.js'

/** Au hasard, sans biais (Fisher-Yates). */
export function melanger(liste, hasard = Math.random) {
  const t = [...liste]
  for (let i = t.length - 1; i > 0; i--) { const k = Math.floor(hasard() * (i + 1)); [t[i], t[k]] = [t[k], t[i]] }
  return t
}

const EXACT = 12 // au-delà, essayer toutes les équipes serait trop long

/** Deux équipes, à une personne près. niveau : identifiant → points ; absent, c'est le pur hasard. */
export function faireEquipes(ids, niveau = null, hasard = Math.random) {
  const t = melanger(ids, hasard)
  const moitie = Math.ceil(t.length / 2)
  const couper = (dedans) => [t.filter((_, i) => dedans(i)), t.filter((_, i) => !dedans(i))]
  const auHasard = couper((i) => i < moitie)
  if (!niveau || t.length < 3 || t.length > EXACT) return auHasard
  const ecart = ([a, b]) => Math.abs(moyenne(a.map(niveau)) - moyenne(b.map(niveau)))
  let meilleur = auHasard
  for (let masque = 1; masque < 2 ** t.length; masque++) {
    const camps = couper((i) => masque & (1 << i))
    if (camps[0].length === moitie && ecart(camps) < ecart(meilleur) - 0.001) meilleur = camps
  }
  return meilleur
}

/** Plusieurs équipes de cette taille ; qui reste en trop complète les dernières. niveau : les forts d'abord, répartis en serpentin ; absent, le hasard. */
export function formerEquipes(ids, taille, niveau = null, hasard = Math.random) {
  const t = melanger(ids, hasard)
  if (niveau) t.sort((a, b) => niveau(b) - niveau(a))
  const nb = Math.max(1, Math.floor(t.length / taille))
  const equipes = Array.from({ length: nb }, () => [])
  t.forEach((id, i) => { const [tour, k] = [Math.floor(i / nb), i % nb]; equipes[tour % 2 ? nb - 1 - k : k].push(id) })
  return equipes
}
