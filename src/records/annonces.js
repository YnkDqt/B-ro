// « Je vais le battre » : un record visé avant une date. La base dit s'il est tenu (v_annonces). Pur et testé.
import { jourLocal } from '../noyau/temps.js'
import { afficherValeur } from './valeurs.js'

export const DUREES = [{ id: 7, nom: '1 semaine' }, { id: 30, nom: '1 mois' }, { id: 90, nom: '3 mois' }]

/** Annonces en cours, la plus pressée d'abord. disciplineId : pour un seul record. */
export const annoncesEnCours = (annonces, disciplineId) => annonces
  .filter((a) => a.etat === 'en_cours' && (!disciplineId || a.discipline_id === disciplineId))
  .sort((a, b) => new Date(a.limite) - new Date(b.limite))

/** « encore 6 jours », « dernier jour », ou « en attente d'un pote » quand la date est passée et qu'une marque reste à confirmer. */
export function resteJours(limite, maintenant = new Date()) {
  const jours = Math.round((new Date(jourLocal(new Date(limite))) - new Date(jourLocal(maintenant))) / 86400000)
  if (jours < 0 || new Date(limite) < maintenant) return 'en attente d’un pote'
  return jours === 0 ? 'dernier jour' : jours === 1 ? 'encore 1 jour' : `encore ${jours} jours`
}

/** Le titre et le détail d'une annonce. quoi : en_cours, tenue ou ratee. nom : identifiant → nom, avec « toi » pour moi. */
export function phraseAnnonce(a, { record, nom, moiId, quoi = a.etat }) {
  const moi = a.joueur_id === moiId
  const qui = nom(a.joueur_id)
  const texte = `${record?.nom ?? 'Record'} : il faut faire mieux que ${afficherValeur(a.valeur, record)}`
  if (quoi === 'tenue') return { titre: moi ? 'Tu l’avais dit, tu l’as fait' : `${qui} l’avait dit, et l’a fait`, texte: `${record?.nom ?? 'Record'} : mieux que ${afficherValeur(a.valeur, record)}` }
  if (quoi === 'ratee') return { titre: moi ? 'Tu avais dit que tu le battrais…' : `${qui} avait dit qu’on allait voir…`, texte: `${record?.nom ?? 'Record'} : ${afficherValeur(a.valeur, record)} tient toujours` }
  const cible = !a.tenant_id ? 'le record' : a.tenant_id === moiId ? 'te battre' : `battre ${nom(a.tenant_id)}`
  return { titre: `${moi ? 'Tu vas' : `${qui} va`} ${a.tenant_id ? cible : `battre ${cible}`}`, texte }
}
