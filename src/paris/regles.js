// Paris, défis, gages : droits (le serveur les revérifie), répartition des choix, échéances. Pur et testé.

/** Statut affiché d'un pari. Ouvert mais réponses fermées : « scelle » jusqu'au jour du verdict, puis « clos », en attente de la réponse. */
export function etatPari(pari, maintenant = new Date()) {
  if (pari.statut === 'ouvert' && new Date(pari.ferme_le) <= maintenant) return new Date(pari.verdict_le) > maintenant ? 'scelle' : 'clos'
  return pari.statut
}

/** Le pari me concerne : il est ouvert à tout le groupe (entre vide), ou j'y suis. */
export const estDuPari = (pari, monJoueurId) => !pari.entre || pari.entre.includes(monJoueurId)

export function droitsPari(pari, userId, monJoueurId, maintenant = new Date()) {
  const etat = etatPari(pari, maintenant)
  const dedans = estDuPari(pari, monJoueurId)
  return {
    peutMiser: dedans && etat === 'ouvert',
    peutProposer: dedans && ['ouvert', 'scelle', 'clos'].includes(etat),
    peutConfirmer: dedans && etat === 'a_confirmer' && pari.resolu_par !== userId,
    peutAnnuler: pari.cree_par === userId && ['ouvert', 'scelle', 'clos', 'a_confirmer'].includes(etat),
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

/** Un pari peut durer bien plus longtemps qu'un défi. */
export const FINS_PARI = [...ECHEANCES, { id: 'an', nom: '1 an', ans: 1 }, { id: 'dix', nom: '10 ans', ans: 10 }, { id: 'date', nom: 'Une date' }]
export const ANS_MAX = 50

/** Échéance à 23 h 59 (heure locale) du jour visé. */
export function echeance(id, maintenant = new Date()) {
  const e = FINS_PARI.find((x) => x.id === id)
  const d = new Date(maintenant)
  d.setFullYear(d.getFullYear() + (e.ans ?? 0), d.getMonth(), d.getDate() + (e.jours ?? 0))
  d.setHours(23, 59, 0, 0)
  return d
}

/** Jour choisi dans un champ date → fin du pari, ou null s'il est passé, trop loin, ou vide. */
export function finChoisie(jour, maintenant = new Date()) {
  const d = new Date(`${jour}T23:59:00`)
  const max = new Date(maintenant)
  max.setFullYear(max.getFullYear() + ANS_MAX)
  return d > maintenant && d < max ? d : null
}

/** Ce qu'un pari long change, dit avant de le lancer, ou null. Mêmes seuils que la base (22_solo_paris.sql). */
export function phraseLongue(fin, maintenant = new Date()) {
  if (!fin || fin - maintenant <= 31 * 86400000) return null
  const dans = (ans, mois) => { const d = new Date(maintenant); d.setFullYear(d.getFullYear() + ans, d.getMonth() + mois); d.setHours(23, 59, 59); return d }
  const rythme = fin > dans(1, 0) ? 'Un rappel chaque année, puis' : fin > dans(0, 2) ? 'Un rappel chaque mois, puis' : 'Un rappel'
  return `On répond pendant un mois, puis plus personne ne change d’avis. ${rythme} une semaine avant et le jour J.`
}

const ecart = (n, mot) => `Encore ${n} ${mot}${n > 1 && mot !== 'mois' ? 's' : ''}`
/** « Encore 4 ans », « Encore 7 mois », « Encore 12 jours » : le temps qui reste, arrondi. */
function reste(fin, maintenant) {
  const mois = (fin.getFullYear() - maintenant.getFullYear()) * 12 + fin.getMonth() - maintenant.getMonth() - Number(fin.getDate() < maintenant.getDate())
  if (mois >= 12) return ecart(Math.round(mois / 12), 'an')
  return mois >= 2 ? ecart(mois, 'mois') : ecart(Math.ceil((fin - maintenant) / 86400000), 'jour')
}

/** Où en est un pari long, ou commencé avant d'être noté ici : { debut, part (0 à 1), reste }. null s'il est court ou fini. */
export function avancement(pari, maintenant = new Date()) {
  const debut = new Date(pari.debut ? `${pari.debut}T12:00:00` : pari.cree_le)
  const fin = new Date(pari.verdict_le)
  if (pari.statut !== 'ouvert' || fin <= maintenant || (!pari.debut && fin - debut <= 31 * 86400000)) return null
  return { debut, part: Math.max(0, (maintenant - debut) / (fin - debut)), reste: reste(fin, maintenant) }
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
