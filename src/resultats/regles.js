// Règles pures de saisie et de confirmation (le serveur les revérifie). Testées dans regles.test.js.

/**
 * Camps envoyés à saisir_resultat / corriger_resultat.
 * gagnant : 0 ou 1 (index de l'équipe), ou 'egalite'.
 */
export function construireCamps({ equipes, gagnant, scores = [] }) {
  return equipes.map((joueurs, i) => ({
    joueurs: joueurs.filter(Boolean),
    rang: gagnant === 'egalite' || gagnant === i ? 1 : 2,
    score: scores[i] ?? null,
  }))
}

/** Message à afficher, ou null si la saisie peut partir. */
export function erreurSaisie({ equipes, gagnant }) {
  const tous = equipes.flat()
  if (equipes.length < 2 || equipes.some((e) => e.length === 0 || e.some((j) => !j))) return 'Complète les équipes.'
  if (new Set(tous).size !== tous.length) return 'Un joueur est dans les deux équipes.'
  if (gagnant !== 'egalite' && !equipes[gagnant]) return 'Indique qui a gagné.'
  return null
}

/** Équipes d'un résultat chargé, dans l'ordre de saisie. */
export function equipesDe(resultat) {
  return [...resultat.camps].sort((a, b) => a.numero - b.numero).map((c) => c.camp_joueurs.map((cj) => cj.joueur_id))
}

/** Score lisible : « 10 / 8 », ou null si aucun score. */
export function texteScore(resultat) {
  const camps = [...resultat.camps].sort((a, b) => a.numero - b.numero)
  if (camps.every((c) => c.score === null || c.score === undefined)) return null
  return camps.map((c) => c.score ?? '–').join(' / ')
}

/**
 * Ce que la personne peut faire sur un résultat. Reprend la règle SQL peut_confirmer :
 * elle joue, n'est pas l'auteur, et n'est pas dans le camp de l'auteur.
 */
export function droitsSur(resultat, joueurs, userId) {
  const joueurDe = (uid) => joueurs.find((j) => j.user_id === uid)?.id
  const campDe = (jid) => resultat.camps.find((c) => c.camp_joueurs.some((cj) => cj.joueur_id === jid))?.numero ?? null
  const monCamp = campDe(joueurDe(userId))
  const campAuteur = campDe(joueurDe(resultat.saisi_par))
  const estAuteur = resultat.saisi_par === userId
  const adversaire = monCamp !== null && !estAuteur && monCamp !== campAuteur
  return {
    joue: monCamp !== null,
    estAuteur,
    peutConfirmer: adversaire && resultat.statut === 'en_attente',
    peutCorriger: (monCamp !== null || estAuteur) && resultat.statut !== 'annule',
    peutAnnuler: estAuteur && (resultat.statut === 'en_attente' || resultat.statut === 'conteste'),
  }
}

/** Dernières équipes où la personne a joué dans cette discipline (« Mêmes équipes »), ou null. */
export function dernieresEquipes(resultats, disciplineId, monJoueurId) {
  const r = resultats.find((x) => x.discipline_id === disciplineId && x.statut !== 'annule'
    && x.camps.length === 2 && x.camps.some((c) => c.camp_joueurs.some((cj) => cj.joueur_id === monJoueurId)))
  if (!r) return null
  const equipes = equipesDe(r)
  return equipes[0].includes(monJoueurId) ? equipes : [equipes[1], equipes[0]]
}
