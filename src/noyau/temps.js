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

/** Premier jour du trimestre en cours, « 2026-10-01 » (heure locale). */
export function debutSaison(date = new Date()) {
  return `${date.getFullYear()}-${String(Math.floor(date.getMonth() / 3) * 3 + 1).padStart(2, '0')}-01`
}

/** Jour local au format des champs date : « 2026-12-30 ». */
export function jourLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Jour choisi dans un champ date → date à enregistrer : midi ce jour-là, ou null pour aujourd'hui. */
export const dateChoisie = (jour) => (jour === jourLocal() ? null : new Date(`${jour}T12:00:00`).toISOString())

/** Message si ce jour ne va pas (vide ou à venir), sinon null. */
export const erreurJour = (jour) => (!jour || jour > jourLocal() ? 'Choisis une date passée ou aujourd’hui.' : null)

/** Titre d'un jour dans le journal : « Aujourd’hui », « Hier », « Samedi 26 décembre ». */
export function titreJour(date, maintenant = new Date()) {
  const jour = jourLocal(new Date(date))
  const hier = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - 1)
  if (jour === jourLocal(maintenant)) return 'Aujourd’hui'
  if (jour === jourLocal(hier)) return 'Hier'
  const options = { weekday: 'long', day: 'numeric', month: 'long' }
  if (new Date(date).getFullYear() !== maintenant.getFullYear()) options.year = 'numeric'
  const texte = new Date(date).toLocaleDateString('fr-FR', options)
  return texte[0].toUpperCase() + texte.slice(1)
}

/** « 12 déc. » ; l'année seulement si elle diffère. */
export function dateCourte(date, maintenant = new Date()) {
  const d = new Date(date)
  const options = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== maintenant.getFullYear()) options.year = 'numeric'
  return d.toLocaleDateString('fr-FR', options)
}
