// Géométrie des courbes : échelles, tracés, valeur à une date. Pur et testé.

const MARGE = { haut: 10, bas: 10, gauche: 8, droite: 8 }

const etendue = (valeurs) => {
  const [bas, haut] = [Math.min(...valeurs), Math.max(...valeurs)]
  return bas === haut ? [bas - 1, haut + 1] : [bas, haut]
}

/**
 * series : [{ points: [{ x, y }] }] ; repere : ligne à atteindre [{ x, y }, …] ou null ; sens 'min' : le plus petit est en haut.
 * Renvoie { px, py, instants, bornes } : positions en pixels, dates distinctes, plus petite et plus grande valeur.
 */
export function echelles({ series, repere = null, sens = 'max' }, largeur, hauteur) {
  const points = [...series.flatMap((s) => s.points), ...(repere ?? [])]
  const [x0, x1] = etendue(points.map((p) => p.x))
  const [y0, y1] = etendue(points.map((p) => p.y))
  const part = (y) => (sens === 'min' ? (y - y0) / (y1 - y0) : (y1 - y) / (y1 - y0))
  return {
    px: (x) => MARGE.gauche + ((x - x0) / (x1 - x0)) * (largeur - MARGE.gauche - MARGE.droite),
    py: (y) => MARGE.haut + part(y) * (hauteur - MARGE.haut - MARGE.bas),
    instants: [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b),
    bornes: [y0, y1], dates: [x0, x1],
  }
}

export const trace = (points, { px, py }) => points.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(' ')

/** Dernière valeur connue à cet instant, ou null. */
export const valeurA = (points, x) => points.findLast((p) => p.x <= x)?.y ?? null

/** L'instant le plus proche de cette position. */
export const plusProche = (instants, px, position) => instants.reduce((a, b) => (Math.abs(px(b) - position) < Math.abs(px(a) - position) ? b : a))
