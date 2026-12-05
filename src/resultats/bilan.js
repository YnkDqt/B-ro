// Bilan d'une soirée et visibilité de la carte. Pur et testé.
export const HEURES_BILAN = 12

/** Lignes triées : victoires, puis somme des variations. */
export function lignesBilan(bilan) {
  return [...bilan].sort((a, b) => b.victoires - a.victoires || Number(b.total) - Number(a.total))
}

/** La carte Soirée montre la soirée ouverte, ou le bilan d'une soirée finie il y a moins de 12 h. */
export function soireeAffichee(soiree, maintenant = new Date()) {
  if (!soiree) return null
  if (!soiree.fin) return 'ouverte'
  return maintenant - new Date(soiree.fin) < HEURES_BILAN * 3600000 ? 'bilan' : null
}
