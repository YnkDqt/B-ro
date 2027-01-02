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

/** Jour local au format des champs date : « 2026-12-30 ». */
export function jourLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Le numéro d'une semaine (du lundi au dimanche, heure locale) : deux semaines qui se suivent ont des numéros qui se suivent. */
export const semaineDe = (date) => Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 + 3) / 7)

/** Jour choisi dans un champ date → date à enregistrer : midi ce jour-là, ou null pour aujourd'hui. */
export const dateChoisie = (jour) => (jour === jourLocal() ? null : new Date(`${jour}T12:00:00`).toISOString())

/** Jour corrigé → date à enregistrer, ou null si c'est toujours le même jour (l'heure connue est gardée). */
export const dateCorrigee = (jour, avant) => (jour === jourLocal(new Date(avant)) ? null : dateChoisie(jour) ?? new Date().toISOString())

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

/** « 31 mai », « 1er mai 2028 » : l'année seulement si elle diffère. jour : « 2027-05-31 ». */
export function dateLongue(jour, maintenant = new Date()) {
  const d = new Date(`${jour}T12:00:00`)
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(d.getFullYear() !== maintenant.getFullYear() && { year: 'numeric' }) }).replace(/^1 /, '1er ')
}

/** « 12 déc. » ; l'année seulement si elle diffère. */
export function dateCourte(date, maintenant = new Date()) {
  const d = new Date(date)
  const options = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== maintenant.getFullYear()) options.year = 'numeric'
  return d.toLocaleDateString('fr-FR', options)
}
