import { useState } from 'react'
import { deconnecter } from '../noyau/auth.js'
import { cheminsDeMesPreuves, effacerFichierPreuve } from '../noyau/base-records.js'
import { supprimerMonCompte } from '../noyau/base.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, ConfirmDialog } from '../ui/atomes.jsx'

/** Suppression définitive : preuves effacées par l'API Storage, puis compte supprimé en base. */
export function SupprimerCompte({ userId }) {
  const [ouvert, setOuvert] = useState(false)
  const [etat, setEtat] = useState(null)

  async function supprimer() {
    setOuvert(false)
    setEtat('Suppression…')
    for (const chemin of await cheminsDeMesPreuves(userId)) {
      const { erreur } = await effacerFichierPreuve(chemin)
      if (erreur) return setEtat('Une preuve n’a pas pu être effacée. Rien n’a été supprimé, réessaie.')
    }
    const { erreur } = await supprimerMonCompte()
    if (erreur) return setEtat(messageErreur(erreur))
    await deconnecter()
  }

  return (
    <Card titre="Supprimer mon compte">
      <p className="discret">Ton e-mail, ton pseudo et tes preuves sont effacés. Tes résultats restent dans l’historique de tes groupes sous le nom « Ancien membre ». Si tu es propriétaire d’un groupe, il passe au membre le plus ancien ; s’il n’y en a pas, le groupe est supprimé.</p>
      <Btn variante="danger" onClick={() => setOuvert(true)}>Supprimer mon compte</Btn>
      {etat && <p role="status">{etat}</p>}
      <ConfirmDialog ouvert={ouvert} titre="Supprimer ton compte ?" danger libelleConfirmer="Supprimer définitivement"
        texte="C’est définitif : impossible de revenir en arrière." onConfirmer={supprimer} onAnnuler={() => setOuvert(false)} />
    </Card>
  )
}
