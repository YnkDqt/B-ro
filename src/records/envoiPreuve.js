import { envoyerPreuve } from '../noyau/base-records.js'
import { preparerPreuve } from './image.js'

/** Réduit, réencode puis envoie une photo. Renvoie { chemin } ou { message }. */
export async function envoyerPhoto(groupeId, fichier) {
  let blob
  try { blob = await preparerPreuve(fichier) } catch { return { message: 'Cette image ne peut pas être lue. Essaie une autre photo.' } }
  const { chemin, erreur } = await envoyerPreuve(groupeId, blob)
  return erreur ? { message: 'Envoi de la photo impossible. Vérifie ta connexion.' } : { chemin }
}
