import { creerInvitation } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { lienInvitation } from './invitation.js'

/**
 * Crée une invitation (au nom d'un pote si joueur est donné) et ouvre le partage du téléphone.
 * Renvoie { message, lien } : le lien est rendu quand il faut l'afficher ou qu'il vient d'être copié.
 */
export async function inviter(groupe, joueur = null) {
  const { data, erreur } = await creerInvitation(groupe.id, joueur?.id)
  if (erreur) return { message: messageErreur(erreur) }
  const lien = lienInvitation(window.location.origin, data)
  const texte = joueur ? `${joueur.nom}, tes matchs t’attendent dans « ${groupe.nom} » sur B/ro` : `Rejoins « ${groupe.nom} » sur B/ro`
  if (navigator.share) {
    try {
      await navigator.share({ title: 'B/ro', text: texte, url: lien })
      return { message: null }
    } catch (e) {
      if (e.name === 'AbortError') return { message: null }
    }
  }
  try {
    await navigator.clipboard.writeText(lien)
    return { message: 'Lien copié : colle-le dans un message.', lien }
  } catch {
    return { message: 'Copie ce lien et envoie-le :', lien }
  }
}
