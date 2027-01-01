// Le score d'un match : des points, ou un temps pour une course (en secondes en base, le plus petit gagne). Pur et testé.
import { afficherValeur } from '../records/valeurs.js'

const TEMPS = { unite: 'temps' }

/** temps : vrai pour un jeu au temps (enTemps, src/jeux/catalogue.js). */
export const ecrireScore = (score, temps) => (temps && score !== null ? afficherValeur(score, TEMPS) : score)

/** De combien la barre d'un match penche, en %. */
export function penche(gagnant, perdant, temps) {
  const ecart = temps ? ((perdant - gagnant) / gagnant) * 100 : (gagnant - perdant) * 2.2
  return Math.max(4, Math.min(16, ecart))
}

/** Un temps plus court que celui de quelqu'un classé devant ? camps : [{ rang, score }], score null si on ne le connaît pas. */
export const tempsMelanges = (camps) => camps.some((a) => camps.some((b) => a.score !== null && b.score !== null && a.rang < b.rang && a.score > b.score))
