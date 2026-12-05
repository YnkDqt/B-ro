import { useState } from 'react'
import { creerInvitation } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card } from '../ui/atomes.jsx'
import { lienInvitation } from './invitation.js'

export function CarteInviter({ groupe }) {
  const [lien, setLien] = useState(null)
  const [info, setInfo] = useState(null)

  async function generer() {
    const { data, erreur } = await creerInvitation(groupe.id)
    if (erreur) return setInfo(messageErreur(erreur))
    setLien(lienInvitation(window.location.origin, data))
    setInfo(null)
  }

  async function partager() {
    const texte = `Rejoins « ${groupe.nom} » sur B/ro`
    if (navigator.share) {
      try { await navigator.share({ title: 'B/ro', text: texte, url: lien }) } catch { /* partage annulé */ }
      return
    }
    await navigator.clipboard.writeText(lien)
    setInfo('Lien copié.')
  }

  return (
    <Card titre="Inviter">
      <p className="discret">Le lien marche 7 jours, pour 20 personnes au plus. Il permet de voir tout le groupe : envoie-le seulement à tes amis.</p>
      {lien ? (
        <>
          <p className="chiffre lien-invitation">{lien}</p>
          <div className="rangee">
            <Btn variante="primaire" onClick={partager}>Partager le lien</Btn>
            <Btn onClick={generer}>Nouveau lien</Btn>
          </div>
        </>
      ) : (
        <Btn variante="primaire" onClick={generer}>Créer un lien d’invitation</Btn>
      )}
      {info && <p role="status">{info}</p>}
    </Card>
  )
}
