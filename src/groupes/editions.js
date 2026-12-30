// Nom proposé pour la suite d'un groupe. Pur et testé.
const MAX = 40

/** « Vacances 2026 » → « Vacances 2027 » ; « Les mardis » → « Les mardis 2026 » ; déjà cette année ou plus tard : l'année d'après. */
export function nomSuivant(nom, annee = new Date().getFullYear()) {
  const [, base, fin] = nom.match(/^(.*?)\s*(20\d\d)?$/)
  const suivante = fin ? Math.max(Number(fin) + 1, annee) : annee
  return `${base.slice(0, MAX - 5).trim()} ${suivante}`.trim()
}
