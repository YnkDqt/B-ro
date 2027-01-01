import { useState } from 'react'
import { detacherMembre } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Modal } from '../ui/atomes.jsx'
import { nomARendre } from './profil.js'

/** Le créateur du groupe sépare un compte d'un profil pris par erreur. */
export function ModaleSeparer({ pote, app, onFermer }) {
  const [nom, setNom] = useState(nomARendre(pote))
  const { agir, erreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  return (
    <Modal ouvert titre={`${pote.nom} a pris le mauvais profil ?`} onFermer={onFermer}>
      <p>Les matchs et records de ce profil retournent à un pote sans compte. {pote.nom} reste dans le groupe, avec un profil tout neuf.</p>
      <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); agir(detacherMembre(pote.id, nom)) }}>
        <Field libelle="À qui est ce profil, en vrai ?" maxLength={24} value={nom} placeholder="Son nom" onChange={(e) => setNom(e.target.value)} />
        <Erreur>{erreur}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe || !nom.trim()}>Séparer</Btn>
        </div>
      </form>
      <p className="discret petit">Ce que {pote.nom} a noté depuis sous ce profil y reste aussi.</p>
    </Modal>
  )
}
