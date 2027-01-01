import { copierPreuve, effacerFichierPreuve, saisirPerformance } from '../noyau/base-records.js'
import { messageErreur } from '../noyau/erreurs.js'
import { envoyerPhoto } from './envoiPreuve.js'
import { recordEnBase } from './recordEnBase.js'

/**
 * Note une marque dans un groupe : crée le record s'il le faut, envoie la photo, et l'efface si la marque est refusée.
 * photo : { fichier } choisi à l'instant, { chemin } d'une de mes photos à copier, ou null. quand : date, ou null pour maintenant.
 * @returns {Promise<{ id?: string, chemin?: string | null, message?: string }>} id : le record.
 */
export async function noterMarque({ groupeId, record, joueurId, marque, quand, photo }) {
  const { id, message } = await recordEnBase(groupeId, record)
  if (message) return { message }
  let chemin = null
  if (photo?.fichier) {
    const envoi = await envoyerPhoto(groupeId, photo.fichier)
    if (envoi.message) return envoi
    chemin = envoi.chemin
  } else if (photo?.chemin) {
    const copie = await copierPreuve(photo.chemin, groupeId)
    if (copie.erreur) return { message: 'La photo n’a pas pu être copiée. Vérifie ta connexion et réessaie.' }
    chemin = copie.chemin
  }
  const { erreur } = await saisirPerformance(groupeId, id, joueurId, marque, quand, chemin)
  if (erreur && chemin) await effacerFichierPreuve(chemin)
  return erreur ? { message: messageErreur(erreur) } : { id, chemin }
}
