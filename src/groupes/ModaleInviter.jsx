import { useEffect, useState } from 'react'
import { creerInvitation } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'
import { lienInvitation, lienWhatsApp, texteInvitation } from './invitation.js'

// Sur ordinateur, la fenêtre de partage du système peut geler le navigateur (vu dans Vivaldi) : réservé aux écrans tactiles.
const PARTAGE = Boolean(navigator.share) && window.matchMedia('(pointer: coarse)').matches

/** Le lien d'invitation, toujours visible, à envoyer par WhatsApp, à copier ou à partager. joueur : pote sans compte à qui il rendra ses matchs, ou null pour tout le monde. */
export function ModaleInviter({ groupe, joueur, onFermer }) {
  const [lien, setLien] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [copie, setCopie] = useState(false)
  useEffect(() => {
    let actif = true
    creerInvitation(groupe.id, joueur?.id).then((r) => {
      if (!actif) return
      if (r.erreur) setErreur(messageErreur(r.erreur))
      else setLien(lienInvitation(window.location.origin, r.data))
    })
    return () => { actif = false }
  }, [groupe.id, joueur?.id])
  const texte = texteInvitation(groupe, joueur)

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien)
      setCopie(true)
    } catch {
      setErreur('La copie est bloquée ici. Sélectionne le lien et copie-le à la main.')
    }
  }
  async function partager() {
    try {
      await navigator.share({ title: 'B/ro', text: texte, url: lien })
    } catch (e) {
      if (e.name !== 'AbortError') setErreur('Le partage n’a pas marché. Copie le lien.')
    }
  }

  return (
    <Modal ouvert titre={joueur ? `Inviter ${joueur.nom}` : 'Inviter la bande'} onFermer={onFermer} actions={<Btn onClick={onFermer}>Fermer</Btn>}>
      <p className="discret">{joueur ? `Ce lien est pour ${joueur.nom} seulement : en s’inscrivant, tous ses matchs déjà notés lui reviennent.` : 'Le même lien pour tout le monde, jusqu’à 20 personnes.'} Valable 7 jours.</p>
      {!lien && !erreur && <p className="discret">On prépare le lien…</p>}
      <Erreur>{erreur}</Erreur>
      {lien && (
        <div className="pile">
          <p className="lien-invitation">{lien}</p>
          <a className="btn btn--primaire" href={lienWhatsApp(texte, lien)} target="_blank" rel="noreferrer">Envoyer par WhatsApp</a>
          <Btn onClick={copier}>{copie ? 'Lien copié' : 'Copier le lien'}</Btn>
          {PARTAGE && <Btn onClick={partager}>Autre appli</Btn>}
        </div>
      )}
    </Modal>
  )
}
