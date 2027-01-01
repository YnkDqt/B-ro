// Les championnats du groupe et qui y règne. Pur.
import { vainqueurs } from '../pronos/calcul.js'
import { anneesDuJeu, gagnants, regne } from './calcul.js'

/** Chaque jeu qui a des années gagnées, et les pronos foot : [{ id, nom, categorie, regne, vers }], le plus disputé d'abord. */
export function championnats({ groupe, donnees }) {
  const jeux = groupe.disciplines.filter((d) => d.mode !== 'performance').map((jeu) => ({
    id: jeu.id, nom: jeu.nom, vers: ['jeu', { id: jeu.id, champions: true }],
    lignes: anneesDuJeu(donnees.annees, donnees.resultats, jeu, donnees.saisons).map((a) => ({ nom: a.nom, gagnants: gagnants(a) })),
  }))
  const pronos = { id: 'pronos', nom: 'Pronos foot', vers: ['pronos', { champions: true }], lignes: donnees.pronos.map((s) => ({ nom: s.nom, gagnants: vainqueurs(s) })) }
  return [...jeux, pronos].map(({ lignes, ...c }) => ({ ...c, categorie: 'Les champions', regne: regne(lignes) }))
    .filter((c) => c.regne).sort((a, b) => b.regne.annees - a.regne.annees || a.nom.localeCompare(b.nom, 'fr'))
}
