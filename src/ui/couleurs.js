// Couleurs de joueurs : mêmes clés que joueurs.couleur en base (12_potes_records.sql), teintes dans palette.css.
export const COULEURS = [
  { id: 'jaune', nom: 'Jaune' }, { id: 'bleu', nom: 'Bleu' }, { id: 'vert', nom: 'Vert' }, { id: 'rose', nom: 'Rose' },
  { id: 'violet', nom: 'Violet' }, { id: 'turquoise', nom: 'Turquoise' }, { id: 'citron', nom: 'Citron' }, { id: 'corail', nom: 'Corail' },
]

export const teinte = (joueur) => `var(--j-${joueur?.couleur ?? 'ancien'})`

/** À poser sur un élément : sa règle CSS lit ensuite var(--j). */
export const styleJoueur = (joueur) => ({ '--j': teinte(joueur) })

/** Fond d'un camp : une bande par joueur, inclinée comme la barre, sur la largeur x (en %). */
export function fondCamp(joueurs, x = 100) {
  if (joueurs.length < 2) return teinte(joueurs[0])
  const pas = x / joueurs.length
  return `linear-gradient(105deg, ${joueurs.map((j, i) => `${teinte(j)} ${(i * pas).toFixed(1)}% ${((i + 1) * pas).toFixed(1)}%`).join(', ')})`
}
