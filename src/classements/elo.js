// Aperçu des variations Elo avant confirmation. Même formule que recalculer_elo (05_elo.sql),
// mais le calcul qui compte est toujours celui de la base.
export const ELO_DEPART = 1000
const K = 32

/**
 * @param {{ moy: number, rang: number }[]} camps Elo moyen de chaque camp et son rang (1 = gagnant)
 * @returns {number[]} variation de chaque camp (non arrondie)
 */
export function variationsElo(camps) {
  const n = camps.length
  if (n < 2) return camps.map(() => 0)
  return camps.map((a, i) => {
    let d = 0
    camps.forEach((b, j) => {
      if (i === j) return
      const s = a.rang < b.rang ? 1 : a.rang === b.rang ? 0.5 : 0
      d += K * (s - 1 / (1 + 10 ** ((b.moy - a.moy) / 400)))
    })
    return d / (n - 1)
  })
}

export function moyenne(valeurs) {
  return valeurs.length ? valeurs.reduce((s, v) => s + v, 0) / valeurs.length : ELO_DEPART
}

/** « +14 », « −16 », « = » (signe moins typographique). */
export function texteDelta(delta) {
  const r = Math.round(delta)
  if (r === 0) return '='
  return r > 0 ? `+${r}` : `−${Math.abs(r)}`
}
