// Droits sur une performance (le serveur les revérifie) et lecture de l'historique des records. Pur et testé.

export function droitsSurPerf(perf, joueurs, userId) {
  const joueur = joueurs.find((j) => j.id === perf.joueur_id)
  const estAuteur = perf.saisi_par === userId
  const estJoueur = joueur?.user_id === userId
  return {
    peutConfirmer: perf.statut === 'en_attente' && !estAuteur && !estJoueur,
    peutAnnuler: estAuteur && (perf.statut === 'en_attente' || perf.statut === 'conteste'),
    peutAjouterPreuve: !perf.preuve_chemin && (estAuteur || estJoueur) && perf.statut !== 'annule',
    peutRetirerPreuve: Boolean(perf.preuve_chemin) && perf.preuve_par === userId,
  }
}

/** Le record que cette performance a battu (précédent dans l'historique), ou null. */
export function recordPrecedent(perfId, historique) {
  const h = historique.find((x) => x.id === perfId)
  if (!h) return null
  return historique
    .filter((x) => x.discipline_id === h.discipline_id && x.saisi_le < h.saisi_le)
    .sort((a, b) => (a.saisi_le < b.saisi_le ? 1 : -1))[0] ?? null
}

/** Nombre de records en cours par joueur, du plus grand au plus petit. */
export function recordsParJoueur(historique) {
  const compte = new Map()
  historique.filter((h) => h.en_cours).forEach((h) => {
    const c = compte.get(h.joueur_id) ?? { joueur_id: h.joueur_id, nom: h.nom, nb: 0 }
    c.nb += 1
    compte.set(h.joueur_id, c)
  })
  return [...compte.values()].sort((a, b) => b.nb - a.nb || a.nom.localeCompare(b.nom, 'fr'))
}
