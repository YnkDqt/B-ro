// Prendre le profil d'un pote : ce qu'il contient, en phrases. Pur et testé.
import { dateCourte } from '../noyau/temps.js'

const compter = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** « Dernière fois le 30 déc. : 14 parties et 2 marques. » ; apercu : { parties, records, derniere }. */
export function contenuProfil({ parties, records, derniere }, maintenant = new Date()) {
  const morceaux = [parties && compter(parties, 'partie'), records && compter(records, 'marque')].filter(Boolean)
  if (!morceaux.length) return 'Rien n’est encore noté à ce nom.'
  return `${morceaux.join(' et ')}. Dernière fois : ${dateCourte(derniere, maintenant)}`
}

/** Le nom à rendre à un profil qu'on sépare d'un compte : celui écrit par les potes, sauf si c'est aussi le nom de la personne. */
export const nomARendre = (joueur) => (joueur.nom_avant && joueur.nom_avant.toLowerCase() !== joueur.nom.toLowerCase() ? joueur.nom_avant : '')
