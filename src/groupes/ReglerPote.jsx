import { useState } from 'react'
import { renommerPote, retirerPote } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Modal } from '../ui/atomes.jsx'
import { ChoixCouleur } from './ChoixCouleur.jsx'

/** Réglages d'un pote sans compte. */
export function ReglerPote({ pote, app, onFermer }) {
  const [nom, setNom] = useState(pote.nom)
  const { agir, erreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  const { agir: retirer, erreur: erreurRetrait } = useAction(() => { app.recharger(); app.allerA('bande') })
  return (
    <Modal ouvert titre={pote.nom} onFermer={onFermer}>
      <ChoixCouleur joueur={pote} marque={pote.nom.slice(0, 5)} onChange={app.recharger} />
      <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); agir(renommerPote(pote.id, nom)) }}>
        <Field libelle="Son nom" maxLength={24} value={nom} onChange={(e) => setNom(e.target.value)} />
        <Erreur>{erreur ?? erreurRetrait}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Fermer</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe}>Renommer</Btn>
        </div>
      </form>
      <Btn variante="danger" onClick={() => retirer(retirerPote(pote.id))}>Retirer de la bande</Btn>
      <p className="discret petit">Ses anciens matchs restent dans l’historique.</p>
    </Modal>
  )
}
