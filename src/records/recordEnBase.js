import { ajouterDiscipline } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'

/** Identifiant d'un record ; une idée ou un record maison n'est créé qu'au premier usage. Renvoie { id } ou { message }. */
export async function recordEnBase(groupeId, record) {
  if (!record.idee) return { id: record.id }
  const { nom, unite, sens, categorie, suffixe } = record
  const { id, erreur } = await ajouterDiscipline(groupeId, { nom, unite, sens, categorie, suffixe })
  return { id, message: messageErreur(erreur) }
}
