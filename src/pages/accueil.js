// Tri de l'accueil : ce qui m'attend, puis ce qui vient de se passer. Pur et testé.
import { droitsDefi, droitsPari, etatPari, monChoix } from '../paris/regles.js'
import { droitsSurPerf } from '../records/regles.js'
import { droitsSur } from '../resultats/regles.js'

/** Ce qui m'attend : confirmations, saisies contestées à corriger, défis où je suis, paris à compléter, objectifs proposés. */
export function aFaire({ groupe, donnees, userId, moiId, maintenant = new Date() }) {
  return {
    resultats: donnees.resultats.filter((r) => droitsSur(r, groupe.joueurs, userId).peutConfirmer),
    performances: donnees.performances.filter((p) => droitsSurPerf(p, groupe.joueurs, userId).peutConfirmer),
    aRevoir: [...donnees.resultats.map((r) => ({ genre: 'match', ...r })), ...donnees.performances.map((p) => ({ genre: 'marque', ...p }))]
      .filter((x) => x.statut === 'conteste' && x.saisi_par === userId),
    defis: donnees.defis.filter((d) => droitsDefi(d, moiId).peutRepondre
      || (['propose', 'en_cours'].includes(d.etat) && [d.auteur_id, d.cible_id].includes(moiId))),
    paris: donnees.paris.filter((p) => droitsPari(p, userId, maintenant).peutConfirmer || etatPari(p, maintenant) === 'clos'
      || (etatPari(p, maintenant) === 'ouvert' && monChoix(p, donnees.mises, moiId) === null)),
    objectifs: donnees.objectifs.filter((o) => !o.accepte_le && o.propose_par !== userId),
  }
}

/** Matchs et marques mélangés, du plus récent au plus ancien, sans ce qui attend déjà ma réponse. */
export function recents(donnees, attente) {
  const vus = new Set([...attente.resultats, ...attente.performances, ...attente.aRevoir].map((x) => x.id))
  return [
    ...donnees.resultats.map((r) => ({ genre: 'match', id: r.id, date: r.joue_le, element: r })),
    ...donnees.performances.map((p) => ({ genre: 'marque', id: p.id, date: p.saisi_le, element: p })),
  ].filter((x) => !vus.has(x.id)).sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** Vrai si je viens d'arriver sans avoir rien joué, alors que des potes sans compte existent : l'un d'eux est peut-être moi. */
export function peutReprendre({ groupe, donnees, moiId }) {
  const actif = donnees.elo.some((e) => e.joueur_id === moiId) || donnees.performances.some((p) => p.joueur_id === moiId)
    || donnees.resultats.some((r) => r.camps.some((c) => c.camp_joueurs.some((j) => j.joueur_id === moiId)))
    || donnees.defis.some((d) => [d.auteur_id, d.cible_id].includes(moiId)) || donnees.mises.some((m) => m.joueur_id === moiId)
  return groupe.role !== 'proprietaire' && !actif && groupe.joueurs.some((j) => j.actif && j.invite)
}
