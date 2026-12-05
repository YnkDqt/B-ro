// Navigation par état (pas de routeur). Ordre = ordre de la barre du bas.
export const ENTREES = [
  { id: 'fil', libelle: 'Fil', icone: 'fil' },
  { id: 'classements', libelle: 'Classements', icone: 'classements' },
  { id: 'ajouter', libelle: 'Ajouter', icone: 'plus' },
  { id: 'records', libelle: 'Records', icone: 'records' },
  { id: 'paris', libelle: 'Paris & défis', icone: 'paris' },
]

export const PAGES = [...ENTREES.map((e) => e.id), 'profil', 'groupe']
export const PAGE_DEPART = 'fil'

/** Page valable ou page de départ. */
export function pageValide(id) {
  return PAGES.includes(id) ? id : PAGE_DEPART
}

/** Pastilles de la navigation : à confirmer (Fil) ; défis et paris qui attendent (Paris & défis). */
export function pastilles(actions) {
  if (!actions) return { fil: 0, paris: 0, total: 0 }
  const fil = (actions.resultats ?? 0) + (actions.performances ?? 0)
  const paris = (actions.defis ?? 0) + (actions.paris ?? 0)
  return { fil, paris, total: fil + paris }
}
