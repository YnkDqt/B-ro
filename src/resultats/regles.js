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
  if (equipes.length < 2 || equipes.some((e) => e.length === 0 || e.some((j) => !j))) return 'Choisis au moins un joueur de chaque côté.'
  if (new Set(tous).size !== tous.length) return 'Un joueur est dans les deux équipes.'
  if (equipes.some((e) => e.length > 6)) return '6 joueurs par équipe au plus.'
  if (gagnant !== 'egalite' && !equipes[gagnant]) return 'Indique qui a gagné.'
  return null
}

/** Rang et score de chaque camp, dans l'ordre de saisie, avec ses joueurs. */
export function campsDe(resultat) {
  return [...resultat.camps].sort((a, b) => a.numero - b.numero)
    .map((c) => ({ rang: c.rang, score: c.score, joueurs: c.camp_joueurs.map((cj) => cj.joueur_id) }))
}

/** Les camps qui ont gagné : les premiers, co-vainqueurs compris, s'il y a quelqu'un derrière ; aucun quand tout le monde est à égalité. camps : campsDe(). */
export function vainqueurs(camps) {
  const premiers = camps.filter((c) => c.rang === 1)
  return premiers.length < camps.length ? premiers : []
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
    peutAnnuler: estAuteur && (['en_attente', 'conteste'].includes(resultat.statut) || (resultat.statut === 'confirme' && resultat.auto)),
  }
}
