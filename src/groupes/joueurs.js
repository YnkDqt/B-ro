// Lecture des joueurs d'un groupe. Pur et testé.

export const joueurDe = (groupe, id) => groupe.joueurs.find((j) => j.id === id)
export const joueurDuCompte = (groupe, userId) => groupe.joueurs.find((j) => j.user_id === userId)

/** La page d'une personne : mon espace, ou celui d'un pote. À passer à allerA. */
export const pageJoueur = (id, moiId) => (id === moiId ? ['moi'] : ['pote', { id }])

/** Joueurs actifs, la personne connectée d'abord, puis par ordre alphabétique. */
export function joueursActifs(groupe, moiId) {
  return groupe.joueurs.filter((j) => j.actif)
    .sort((a, b) => Number(b.id === moiId) - Number(a.id === moiId) || a.nom.localeCompare(b.nom, 'fr'))
}

/** Les joueurs actifs, plus ceux de ids qui sont partis depuis : pour relire une vieille saisie. */
export function joueursAvec(groupe, moiId, ids) {
  return [...joueursActifs(groupe, moiId), ...groupe.joueurs.filter((j) => !j.actif && ids.includes(j.id))]
}

/** Fonction identifiant → nom, avec « toi » pour la personne connectée. */
export const nommer = (groupe, moiId, toi = 'toi') => (id) => (id === moiId ? toi : joueurDe(groupe, id)?.nom ?? 'Quelqu’un')

export const majuscule = (texte) => texte[0].toUpperCase() + texte.slice(1)

/** « Léo », « Léo et Karim », « Léo, Karim et Julie ». */
export function enumerer(noms) {
  return noms.length < 2 ? noms[0] ?? '' : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
}

/** « Léo, Karim ; Julie » → ['Léo', 'Karim', 'Julie'] : nettoyés, sans doublon. */
export function lireNoms(texte) {
  const vus = new Set()
  return String(texte ?? '').split(/[,;\n]+/).map((n) => n.trim().replace(/\s+/g, ' ')).filter((n) => {
    const cle = n.toLowerCase()
    if (!n || vus.has(cle)) return false
    vus.add(cle)
    return true
  })
}
