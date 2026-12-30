import { useState } from 'react'
import { ouvrirSoiree } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Erreur, Field, Modal } from '../ui/atomes.jsx'

export function ModaleSoiree({ ouvert, groupe, onFermer, onLancee }) {
  const [nom, setNom] = useState('')
  const [erreur, setErreur] = useState(null)

  async function lancer(e) {
    e.preventDefault()
    const { erreur: err } = await ouvrirSoiree(groupe.id, nom)
    if (err) return setErreur(messageErreur(err))
    onLancee()
  }
  return (
    <Modal ouvert={ouvert} titre="Lancer une soirée" onFermer={onFermer}>
      <form className="pile" noValidate onSubmit={lancer}>
        <p className="discret">Tous les matchs notés jusqu’à la fin de la soirée comptent dans son bilan.</p>
        <Field libelle="Son nom (facultatif)" maxLength={40} value={nom} placeholder="Soirée du jour" onChange={(e) => setNom(e.target.value)} />
        <Erreur>{erreur}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire">Lancer</Btn>
        </div>
      </form>
    </Modal>
  )
}
