// Petits outils communs aux moteurs de comptage. Purs.
export const copie = (x) => structuredClone(x)
export const suivant = (i, nb) => (i + 1) % nb

/** Compare deux clés (tableaux de nombres), la plus grande d'abord. */
const comparer = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i]; return 0 }

/** Clés → rangs de compétition (1, 1, 3). */
export const rangsDepuisCles = (cles) => cles.map((c) => 1 + cles.filter((d) => comparer(d, c) < 0).length)
