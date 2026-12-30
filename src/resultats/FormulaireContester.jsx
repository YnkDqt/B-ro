import { useState } from 'react'
import { Btn, Field } from '../ui/atomes.jsx'

/** « Non, à revoir » : un mot d'explication, facultatif. Sert aux matchs et aux records. */
export function FormulaireContester({ occupe, onRetour, onEnvoyer }) {
  const [motif, setMotif] = useState('')
  return (
    <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); onEnvoyer(motif) }}>
      <Field libelle="Qu’est-ce qui ne va pas ? (facultatif)" maxLength={200} value={motif} placeholder="C’était 10 à 9" onChange={(e) => setMotif(e.target.value)} />
      <div className="modale__actions">
        <Btn onClick={onRetour}>Retour</Btn>
        <Btn type="submit" variante="primaire" disabled={occupe}>Envoyer</Btn>
      </div>
    </form>
  )
}
