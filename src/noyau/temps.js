// Dates lisibles, heure locale. Pur et testé.
export function ilYA(date, maintenant = new Date()) {
  const d = new Date(date)
  const min = Math.round((maintenant - d) / 60000)
  if (min < 1) return 'à l’instant'
  if (min < 60) return `il y a ${min} min`
  const jourDe = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate())
  const jours = Math.round((jourDe(maintenant) - jourDe(d)) / 86400000)
  if (jours === 0) return `il y a ${Math.round(min / 60)} h`
  if (jours === 1) return 'hier'
  if (jours < 7) return `il y a ${jours} jours`
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

/** Saison = trimestre civil : « T4 2026 ». */
export function saisonDe(date = new Date()) {
  const d = new Date(date)
  return `T${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`
}

/** « 12 déc. » ; l'année seulement si elle diffère. */
export function dateCourte(date, maintenant = new Date()) {
  const d = new Date(date)
  const options = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== maintenant.getFullYear()) options.year = 'numeric'
  return d.toLocaleDateString('fr-FR', options)
}
