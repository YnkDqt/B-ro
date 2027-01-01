// Tri de l'accueil : ce qui m'attend, et l'accueil d'un nouveau. Pur et testé.
import { droitsDefi, droitsPari, estDuPari, etatPari, monChoix } from '../paris/regles.js'
import { droitsSurPerf } from '../records/regles.js'
import { droitsSur } from '../resultats/regles.js'

const JOURS_REFUS = 7

/** Ce qui m'attend : confirmations, saisies contestées à corriger (une marque refusée, une semaine seulement : elle peut rester telle quelle), défis où je suis, paris à compléter, objectifs proposés. */
export function aFaire({ groupe, donnees, userId, moiId, maintenant = new Date() }) {
  return {
    resultats: donnees.resultats.filter((r) => droitsSur(r, groupe.joueurs, userId).peutConfirmer),
    performances: donnees.performances.filter((p) => droitsSurPerf(p, groupe.joueurs, userId).peutConfirmer),
    aRevoir: [...donnees.resultats.map((r) => ({ genre: 'match', ...r })), ...donnees.performances.map((p) => ({ genre: 'marque', ...p }))]
      .filter((x) => x.statut === 'conteste' && !x.perso && x.saisi_par === userId && (x.genre === 'match' || maintenant - new Date(x.saisi_le) < JOURS_REFUS * 86400000)),
    defis: donnees.defis.filter((d) => droitsDefi(d, moiId).peutRepondre
      || (['propose', 'en_cours'].includes(d.etat) && [d.auteur_id, d.cible_id].includes(moiId))),
    paris: donnees.paris.filter((p) => estDuPari(p, moiId) && (droitsPari(p, userId, moiId, maintenant).peutConfirmer || etatPari(p, maintenant) === 'clos'
      || (etatPari(p, maintenant) === 'ouvert' && monChoix(p, donnees.mises, moiId) === null))),
    objectifs: donnees.objectifs.filter((o) => !o.accepte_le && o.propose_par !== userId),
  }
}

/** Vrai si je viens d'arriver sans avoir rien joué ni pris de profil, alors que des potes sans compte existent : l'un d'eux est peut-être moi. */
export function peutReprendre({ groupe, donnees, moiId }) {
  const actif = donnees.elo.some((e) => e.joueur_id === moiId) || donnees.performances.some((p) => p.joueur_id === moiId)
    || donnees.resultats.some((r) => r.camps.some((c) => c.camp_joueurs.some((j) => j.joueur_id === moiId)))
    || donnees.defis.some((d) => [d.auteur_id, d.cible_id].includes(moiId)) || donnees.mises.some((m) => m.joueur_id === moiId)
  return groupe.role !== 'proprietaire' && !actif && !groupe.joueurs.find((j) => j.id === moiId)?.nom_avant && groupe.joueurs.some((j) => j.actif && j.invite)
}

const JOURS_NOUVEAU = 14

/** Vrai si j'ai rejoint ce groupe depuis peu sans y avoir noté de marque : le moment de proposer mes records d'ailleurs. Une nouvelle édition repart de zéro. */
export function peutApporter({ groupe, donnees, userId, moiId, maintenant = new Date() }) {
  const membre = groupe.membres.find((m) => m.user_id === userId)
  return !groupe.archive_le && !groupe.suite_de && Boolean(membre) && maintenant - new Date(membre.rejoint_le) < JOURS_NOUVEAU * 86400000
    && !donnees.performances.some((p) => p.joueur_id === moiId) && !peutReprendre({ groupe, donnees, moiId })
}
