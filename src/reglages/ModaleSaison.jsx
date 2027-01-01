import { useState } from 'react'
import { DUREES_SAISON, dureeDe } from '../classements/saison.js'
import { changerSaison } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Erreur, Modal } from '../ui/atomes.jsx'

/** Tous les combien le classement repart à zéro. Seul qui a créé le groupe le change. */
export function ModaleSaison({ app, onFermer }) {
  const { groupe, recharger } = app
  const [choix, setChoix] = useState(groupe.saison)
  const { agir, erreur, occupe } = useAction(() => { recharger(); onFermer() })
  const proprio = groupe.role === 'proprietaire'
  return (
    <Modal ouvert titre="La durée du classement" onFermer={onFermer} actions={proprio ? (
      <>
        <Btn onClick={onFermer}>Retour</Btn>
        <Btn variante="primaire" disabled={occupe || choix === groupe.saison} onClick={() => agir(changerSaison(groupe.id, choix))}>Enregistrer</Btn>
      </>
    ) : <Btn onClick={onFermer}>Retour</Btn>}>
      {proprio && <Choix libelle="Durée" options={DUREES_SAISON} valeur={choix} onChange={setChoix} />}
      <p>{dureeDe(choix).aide}</p>
      <p className="discret">{proprio ? 'Tu peux changer quand tu veux : tout est recompté, aucun match n’est perdu.' : `${groupe.nom} a choisi : ${dureeDe(groupe.saison).nom.toLowerCase()}. Seul qui a créé le groupe peut changer.`}</p>
      <Erreur>{erreur}</Erreur>
    </Modal>
  )
}
