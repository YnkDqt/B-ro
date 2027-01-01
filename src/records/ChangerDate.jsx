import { useState } from 'react'
import { dateCorrigee, erreurJour, jourLocal } from '../noyau/temps.js'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'

/** Le jour d'une marque, à corriger. onEnvoyer(date), ou onRetour si rien n'a changé. */
export function ChangerDate({ date, occupe, onRetour, onEnvoyer }) {
  const [jour, setJour] = useState(jourLocal(new Date(date)))
  const [erreur, setErreur] = useState(null)
  function valider(e) {
    e.preventDefault()
    const msg = erreurJour(jour)
    if (msg) return setErreur(msg)
    const nouvelle = dateCorrigee(jour, date)
    return nouvelle ? onEnvoyer(nouvelle) : onRetour()
  }
  return (
    <form className="pile" noValidate onSubmit={valider}>
      <Field libelle="C’était quand ?" type="date" max={jourLocal()} value={jour} onChange={(e) => { setErreur(null); setJour(e.target.value) }} />
      <Erreur>{erreur}</Erreur>
      <div className="modale__actions">
        <Btn onClick={onRetour}>Retour</Btn>
        <Btn type="submit" variante="primaire" disabled={occupe}>Enregistrer</Btn>
      </div>
    </form>
  )
}
