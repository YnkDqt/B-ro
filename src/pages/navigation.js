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
