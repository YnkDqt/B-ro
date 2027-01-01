// Un concours : lire une liste de questions, reconnaître une bonne réponse, classer. Pur et testé.
import { cleNom } from '../records/catalogue.js'

const MAX = 200

/** Le nom d'une question : son texte, ou son numéro. */
export const titreQuestion = (q, i) => (q.texte ? `${i + 1}. ${q.texte}` : `N° ${i + 1}`)

/**
 * Une ligne par question, numéros et tirets enlevés. deviner : chaque ligne est une réponse à trouver.
 * Sinon : « Question ? réponse » ou « Question = réponse » ; sans réponse, la question seule.
 */
export function lireQuestions(texte, deviner) {
  const couper = (t) => t.trim().slice(0, MAX)
  return String(texte ?? '').split('\n').map((l) => l.trim().replace(/^(\d+\s*[.):]\s+|[-•*]\s+)/, '')).filter(Boolean).map((ligne) => {
    if (deviner) return { reponse: couper(ligne) }
    const egal = ligne.indexOf('=')
    const coupe = egal > 0 ? [ligne.slice(0, egal), ligne.slice(egal + 1)] : ligne.includes('?') ? [ligne.slice(0, ligne.lastIndexOf('?') + 1), ligne.slice(ligne.lastIndexOf('?') + 1)] : [ligne, '']
    return { texte: couper(coupe[0]), reponse: couper(coupe[1]) }
  })
}

/** Sans accent, majuscule, article ni ponctuation. */
export const simplifier = (t) => cleNom(t).replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(?:(?:de|d|du|des|le|la|l|les|un|une|the|a) )+/, '')

/** Une seule lettre changée, ajoutée ou oubliée. */
function presque(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const suite = (x, y) => a.slice(i + x) === b.slice(i + y)
  return suite(1, 1) || suite(1, 0) || suite(0, 1)
}
const LONGUEUR_SURE = 5 // en dessous, une lettre change tout (« pain », « vin »)

/** La réponse colle-t-elle à l'attendue ? Plusieurs bonnes réponses : « menthe / chlorophylle ». L'animateur garde le dernier mot. */
export function colle(reponse, attendue) {
  const r = simplifier(reponse)
  return r !== '' && String(attendue ?? '').split('/').map(simplifier).some((a) => a !== '' && (a === r || (!/\d/.test(a) && a.length >= LONGUEUR_SURE && presque(a, r))))
}

/** Les bonnes réponses évidentes pas encore corrigées → { camp: points }. */
export const evidentes = (q) => Object.fromEntries(q.reponses.filter((r) => r.points === null && colle(r.texte, q.reponse)).map((r) => [r.camp, q.points]))

/** Points donnés à un camp ; ceux qui ont écrit la même chose, pas encore corrigés, ont pareil. */
export function donner(q, camp, points) {
  const texte = simplifier(q.reponses.find((r) => r.camp === camp)?.texte)
  const memes = texte ? q.reponses.filter((r) => r.points === null && simplifier(r.texte) === texte).map((r) => r.camp) : []
  return Object.fromEntries([...memes, camp].map((c) => [c, points]))
}

/** Les notes possibles : trois boutons pour une réponse écrite, tous les points à voix haute. */
export function notesPossibles({ points }, ecrit) {
  if (!ecrit) return Array.from({ length: points + 1 }, (_, n) => ({ id: n, nom: String(n) }))
  return [{ id: 0, nom: 'Faux' }, ...(points > 1 ? [{ id: Math.ceil(points / 2), nom: 'Presque' }] : []), { id: points, nom: 'Juste' }]
}

/** Camps du plus fort au plus faible, avec leur rang : 1, 1, 3. */
export const classement = (camps) => [...camps].sort((a, b) => b.total - a.total).map((c) => ({ ...c, rang: 1 + camps.filter((x) => x.total > c.total).length }))

/** Ceux à montrer sur l'accueil : en cours pour tous, en préparation pour qui anime. */
export const concoursAMontrer = (liste, userId) => liste.filter((c) => c.statut === 'en_cours' || (c.statut === 'prepare' && c.anime_par === userId))
