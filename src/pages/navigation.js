// Navigation par état (pas de routeur). Ordre = ordre de la barre du bas.
export const ENTREES = [
  { id: 'accueil', libelle: 'Accueil' },
  { id: 'records', libelle: 'Records' },
  { id: 'ajouter', libelle: 'Ajouter' },
  { id: 'classement', libelle: 'Classement' },
  { id: 'bande', libelle: 'La bande' },
]
export const PAGE_DEPART = 'accueil'

// Pages ouvertes depuis une autre. Les saisies prennent tout l'écran du téléphone, sans barre du bas.
const DETAILS = ['fiche', 'pote', 'profil', 'compte', 'groupe', 'paris', 'objectif', 'objectifs', 'jeux', 'jeu', 'reglages', 'reglerJeux', 'reglerRecords']
const SAISIES = ['ajouter', 'match', 'record', 'marque', 'defi', 'pari', 'bravo', 'compter', 'partie']
export const PAGES = [...new Set([...ENTREES.map((e) => e.id), ...DETAILS, ...SAISIES])]

/** Entrées en plus sur ordinateur, où la place ne manque pas. */
export const ENTREES_RAIL = [...ENTREES.filter((e) => e.id !== 'ajouter'), { id: 'jeux', libelle: 'Jeux et règles' }, { id: 'reglages', libelle: 'Réglages' }]

/** Page valable ou page de départ. */
export function pageValide(id) {
  return PAGES.includes(id) ? id : PAGE_DEPART
}

/** Vrai si la page garde l'en-tête et la barre du bas sur téléphone. */
export const avecCadre = (page) => !SAISIES.includes(page)

/** Nombre de choses qui attendent la personne (pastille de l'Accueil et badge de l'icône). */
export function totalActions(actions) {
  return Object.values(actions ?? {}).reduce((s, n) => s + n, 0)
}

/**
 * Historique du navigateur (bouton retour du téléphone). profondeur : nombre de pages au-dessus de l'accueil.
 * Un onglet, la partie en cours ou la page de réussite, se pose toujours juste au-dessus de l'accueil ; les autres pages s'empilent.
 * @returns {{ reculer: number, empiler: boolean }}
 */
export function transition(profondeur, cible) {
  if (cible === PAGE_DEPART) return { reculer: profondeur, empiler: false }
  const racine = ['bravo', 'partie'].includes(cible) || (cible !== 'ajouter' && ENTREES.some((e) => e.id === cible))
  return { reculer: racine ? profondeur : 0, empiler: true }
}
