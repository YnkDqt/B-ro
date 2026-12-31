// Objectifs perso de l'année : phrases, avancement, rythme. Pur et testé (la base calcule départ, actuel et date de réussite).
import { dateCourte } from '../noyau/temps.js'
import { phraseObjectif } from '../objectifs/regles.js'
import { cleNom, cleRecord } from '../records/catalogue.js'
import { afficherValeur, bat } from '../records/valeurs.js'

/** À faire une seule fois : un total d'une unité, sans unité écrite. */
export const uneFois = (o) => o.genre === 'total' && Number(o.cible) === 1 && !o.suffixe

/** « 10 km en 45:00 ou moins », « Courir : 1 000 km », « Finir un marathon ». */
export function phraseAnnuel(o) {
  if (o.genre === 'marque') return phraseObjectif({ seuil: o.cible }, o)
  return uneFois(o) ? o.nom : `${o.nom} : ${afficherValeur(o.cible, o)}`
}

/** Années où l'on peut se fixer un objectif : celle en cours, et la suivante dès décembre. */
export function anneesOuvertes(maintenant = new Date()) {
  const annee = maintenant.getFullYear()
  return maintenant.getMonth() === 11 ? [annee, annee + 1] : [annee]
}

/** Année à montrer : celle en cours si elle a des objectifs ; sinon la prochaine qui s'ouvre. */
export const anneeActive = (annuels, maintenant = new Date()) =>
  (annuels.some((o) => o.annee === maintenant.getFullYear()) ? maintenant.getFullYear() : anneesOuvertes(maintenant).at(-1))

export const miens = (annuels, userId, annee) => annuels.filter((o) => o.user_id === userId && o.annee === annee)
export const dansGroupe = (annuels, groupeId, annee) => annuels.filter((o) => o.annee === annee && o.groupes.includes(groupeId))

const borner = (x) => Math.min(1, Math.max(0, x))
const arrondi = (x, cible) => (cible >= 20 ? Math.round(x) : Math.round(x * 10) / 10)

/** Part de l'année déjà passée, de 0 à 1. */
function partAnnee(annee, maintenant) {
  const debut = new Date(annee, 0, 1)
  return borner((maintenant - debut) / (new Date(annee + 1, 0, 1) - debut))
}

/** « en avance de 40 km », « 12 km de retard », « pile dans le rythme ». */
function rythme(o, fait, part) {
  const ecart = arrondi(fait - Number(o.cible) * part, Number(o.cible))
  if (Math.abs(ecart) < Math.max(1, Number(o.cible) / 100)) return 'pile dans le rythme'
  return ecart > 0 ? `en avance de ${afficherValeur(ecart, o)}` : `${afficherValeur(-ecart, o)} de retard`
}

/**
 * Où en est un objectif : { part (0 à 1, pour la barre), atteint, texte }.
 * Une marque avance de son point de départ vers la cible ; un total se compare au rythme de l'année.
 */
export function avancement(o, maintenant = new Date()) {
  const [cible, depart, actuel] = [o.cible, o.depart, o.actuel].map((x) => (x === null ? null : Number(x)))
  const passe = partAnnee(o.annee, maintenant)
  const finie = passe === 1
  if (o.atteint_le) return { part: 1, atteint: true, texte: `Tenu le ${dateCourte(o.atteint_le, maintenant)}${uneFois(o) ? '' : ` : ${afficherValeur(actuel, o)}`}` }
  if (o.genre === 'total') {
    const texte = uneFois(o) ? (finie ? 'Pas fait' : 'À faire') : [`${afficherValeur(actuel, { unite: 'points' })} sur ${afficherValeur(cible, o)}`, finie ? 'année terminée' : passe > 0 && rythme(o, actuel, passe)].filter(Boolean).join(', ')
    return { part: borner(actuel / cible), atteint: false, texte }
  }
  const reste = (v) => afficherValeur(Math.round(Math.abs(v - cible) * 1000) / 1000, o)
  if (actuel === null) {
    const texte = finie ? 'Aucune marque cette année' : depart === null ? 'Pas encore de marque' : bat(cible, depart, o.sens) ? `Départ : ${afficherValeur(depart, o)}, encore ${reste(depart)}` : `Déjà fait avant : ${afficherValeur(depart, o)}. À refaire`
    return { part: 0, atteint: false, texte }
  }
  return {
    part: bat(cible, depart, o.sens) ? borner((depart - actuel) / (depart - cible)) : 0, atteint: false,
    texte: `${afficherValeur(actuel, o)} cette année, ${finie ? 'manqué de' : 'encore'} ${reste(actuel)}`,
  }
}

/** Points à relier : { points, repere } ; null s'il n'y en a pas deux. etapes : [{ le, valeur }] venues de la base. Un total se compare au rythme de l'année, une marque à sa cible. */
export function courbeAnnuel(o, etapes, maintenant = new Date()) {
  if (uneFois(o) || etapes.length === 0) return null
  const [debut, fin] = [new Date(o.annee, 0, 1).getTime(), new Date(o.annee + 1, 0, 1).getTime() - 1]
  const cible = Number(o.cible)
  const faits = etapes.map((e) => ({ x: new Date(e.le).getTime(), y: Number(e.valeur) }))
  if (o.genre === 'total') return { points: [{ x: debut, y: 0 }, ...faits], repere: { nom: 'le bon rythme', points: [{ x: debut, y: 0 }, { x: fin, y: cible }] } }
  const avant = o.depart !== null && Number(o.depart) !== faits[0].y ? [{ x: debut, y: Number(o.depart) }] : []
  const points = [...avant, ...faits]
  if (points.length < 2) return null
  return { points, repere: { nom: 'l’objectif', points: [{ x: points[0].x, y: cible }, { x: Math.min(maintenant.getTime(), fin), y: cible }] } }
}

const SANS_NOUVELLE = 30 * 86400000

/** Mon total de l'année laissé de côté depuis un mois, ou undefined. avancees : [{ objectif_id, le }], la plus récente d'abord. */
export function aRappeler(objectifs, avancees, maintenant = new Date()) {
  return objectifs.find((o) => {
    if (o.genre !== 'total' || uneFois(o) || o.atteint_le || o.annee !== maintenant.getFullYear()) return false
    const dernier = Math.max(new Date(o.annee, 0, 1), new Date(o.cree_le), new Date(avancees.find((a) => a.objectif_id === o.id)?.le ?? 0))
    return maintenant - dernier > SANS_NOUVELLE
  })
}

/** Message si cet objectif ne peut pas être créé, sinon null. meilleure : ma meilleure marque actuelle, ou undefined. */
export function erreurAnnuel({ genre, nom, cible, suffixe, sens }, meilleure, existants) {
  if (genre === 'marque' && !nom) return 'Choisis un record.'
  if (nom.trim().length < 2 || nom.trim().length > 40) return 'Écris ton objectif en 2 à 40 caractères.'
  if (cible === null) return 'Entre la marque à atteindre.'
  if ((suffixe ?? '').trim().length > 10) return 'L’unité fait 10 caractères au plus.'
  if (genre === 'marque' && meilleure !== undefined && !bat(cible, meilleure, sens)) return 'Tu as déjà fait aussi bien : vise plus haut.'
  if (existants.some((o) => cleNom(o.nom) === cleNom(nom) && o.genre === genre && Number(o.cible) === cible)) return 'Tu as déjà cet objectif.'
  return null
}

/** Mon objectif de l'année que cette marque fait tenir, ou undefined. jour : « 2027-03-12 ». */
export const tenuAvec = ({ annuels, userId, record, valeur, jour }) => miens(annuels, userId, Number(jour.slice(0, 4)))
  .find((o) => o.genre === 'marque' && !o.atteint_le && cleRecord(o) === cleRecord(record) && !bat(o.cible, valeur, o.sens))
