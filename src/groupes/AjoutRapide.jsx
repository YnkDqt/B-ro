import { useState } from 'react'
import { ajouterPotes } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'
import { lireNoms } from './joueurs.js'

/** Écrire un ou plusieurs noms : ils jouent tout de suite, sans compte. */
export function AjoutRapide({ groupe, libelle = 'Son nom', aide, onFini }) {
  const [texte, setTexte] = useState('')
  const { agir, erreur, setErreur, occupe } = useAction((nb) => {
    if (!nb) return 'Ce nom est déjà dans la bande.'
    setTexte('')
    onFini()
    return null
  })

  function ajouter(e) {
    e.preventDefault()
    const noms = lireNoms(texte)
    if (noms.length === 0) return setErreur('Écris au moins un nom.')
    const long = noms.find((n) => n.length > 24)
    if (long) return setErreur(`« ${long} » est trop long : 24 caractères au plus.`)
    agir(ajouterPotes(groupe.id, noms))
  }

  return (
    <form onSubmit={ajouter} className="pile" noValidate>
      <Field libelle={libelle} value={texte} placeholder="Léo, Karim, Julie" autoComplete="off" aide={aide}
        onChange={(e) => { setErreur(null); setTexte(e.target.value) }} />
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire" disabled={occupe}>Ajouter</Btn>
    </form>
  )
}
