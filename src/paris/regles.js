// Paris, défis, gages : droits (le serveur les revérifie), répartition des choix, échéances. Pur et testé.

/** Statut affiché d'un pari : « clos » = ouvert mais échéance passée, en attente d'une réponse. */
export function etatPari(pari, maintenant = new Date()) {
  if (pari.statut === 'ouvert' && new Date(pari.ferme_le) <= maintenant) return 'clos'
  return pari.statut
}

export function droitsPari(pari, userId, maintenant = new Date()) {
  const etat = etatPari(pari, maintenant)
  return {
    peutMiser: etat === 'ouvert',
    peutProposer: etat === 'ouvert' || etat === 'clos',
    peutConfirmer: etat === 'a_confirmer' && pari.resolu_par !== userId,
    peutAnnuler: pari.cree_par === userId && ['ouvert', 'clos', 'a_confirmer'].includes(etat),
  }
}

/** Pour chaque réponse : numéro (à partir de 1), libellé, joueurs qui l'ont choisie. */
export function repartition(pari, mises) {
  const siennes = mises.filter((m) => m.pari_id === pari.id)
  return pari.options.map((libelle, i) => ({
    numero: i + 1,
    libelle,
    joueurs: siennes.filter((m) => m.choix === i + 1).map((m) => m.joueur_id),
  }))
}

export const monChoix = (pari, mises, monJoueurId) =>
  mises.find((m) => m.pari_id === pari.id && m.joueur_id === monJoueurId)?.choix ?? null

/** Libellé d'un défi selon son état, vu par la personne connectée. */
export function libelleDefi(defi, monJoueurId, nom) {
  const cible = nom(defi.cible_id)
  const auteur = nom(defi.auteur_id)
  switch (defi.etat) {
    case 'propose': return defi.cible_id === monJoueurId ? 'À toi de répondre' : `En attente de ${cible}`
    case 'en_cours': return 'En cours'
    case 'reussi': return defi.cible_id === monJoueurId ? 'Réussi : tu gagnes' : `Réussi par ${cible}`
    case 'rate': return defi.auteur_id === monJoueurId ? `Raté par ${cible} : tu gagnes` : `Raté : ${auteur} l’emporte`
    case 'egalite': return 'Égalité'
    case 'expire': return 'Expiré'
    default: return defi.etat
  }
}

/** « Tu défies Léa », « Sam te défie », « Sam défie Léa ». */
export function titreDefi(defi, monJoueurId, nom) {
  if (defi.auteur_id === monJoueurId) return `Tu défies ${nom(defi.cible_id)}`
  if (defi.cible_id === monJoueurId) return `${nom(defi.auteur_id)} te défie`
  return `${nom(defi.auteur_id)} défie ${nom(defi.cible_id)}`
}

export function droitsDefi(defi, monJoueurId) {
  return {
    peutRepondre: defi.etat === 'propose' && defi.cible_id === monJoueurId,
    peutAnnuler: defi.auteur_id === monJoueurId && ['propose', 'en_cours'].includes(defi.etat),
  }
}

/** Défis lancés ensemble à toute la bande : même auteur, même instant. Un défi seul est son propre lot. */
export const lotDe = (defis, defi) => defis.filter((d) => d.auteur_id === defi.auteur_id && d.cree_le === defi.cree_le)

/** Un élément par défi à montrer : { defi, lot }. Un lot n'apparaît qu'une fois ; si j'en fais partie, je ne vois que le mien (lot null). */
export function defisAMontrer(defis, monJoueurId) {
  return defis.flatMap((defi) => {
    const lot = lotDe(defis, defi)
    if (lot.length === 1) return [{ defi, lot: null }]
    const mien = lot.find((d) => d.cible_id === monJoueurId)
    if (mien) return mien === defi ? [{ defi, lot: null }] : []
    return lot[0] === defi ? [{ defi, lot }] : []
  })
}

/** Où noter ce qu'un défi attend : une marque ou un match. */
export const pageNoter = (defi, discipline) => (discipline.unite
  ? ['marque', { record: discipline }] : ['match', { a: [defi.auteur_id], b: [defi.cible_id], jeu: discipline.id }])

/** Gages encore dus, les miens d'abord. */
export function gagesDus(gages, monJoueurId) {
  return gages.filter((g) => !g.honore)
    .sort((a, b) => Number(b.joueur_id === monJoueurId) - Number(a.joueur_id === monJoueurId))
}

export const peutHonorer = (gage, monJoueurId) => !gage.honore && gage.joueur_id !== monJoueurId

export const ECHEANCES = [
  { id: 'jour', nom: 'Demain', jours: 1 },
  { id: 'semaine', nom: '1 semaine', jours: 7 },
  { id: 'mois', nom: '1 mois', jours: 30 },
]

/** Échéance à 23 h 59 (heure locale) du jour visé. */
export function echeance(id, maintenant = new Date()) {
  const e = ECHEANCES.find((x) => x.id === id) ?? ECHEANCES[1]
  const d = new Date(maintenant)
  d.setDate(d.getDate() + e.jours)
  d.setHours(23, 59, 0, 0)
  return d
}

/** Réponses d'un pari : nettoyées, sans doublon (casse ignorée), vides retirées. */
export function nettoyerOptions(options) {
  const vues = new Set()
  return options.map((o) => o.trim()).filter((o) => {
    const cle = o.toLowerCase()
    if (!o || vues.has(cle)) return false
    vues.add(cle)
    return true
  })
}
