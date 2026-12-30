import { useState } from 'react'
import { Choix, Field } from '../ui/atomes.jsx'

const AUTRE = 'autre'

/** Une catégorie existante, ou une nouvelle écrite à la main. */
export function ChoixCategorie({ categories, valeur, onChange }) {
  const [libre, setLibre] = useState(false)
  return (
    <>
      <Choix libelle="Catégorie" options={[...categories.map((c) => ({ id: c, nom: c })), { id: AUTRE, nom: 'Une nouvelle' }]}
        valeur={libre ? AUTRE : valeur} onChange={(c) => { setLibre(c === AUTRE); onChange(c === AUTRE ? '' : c) }} />
      {libre && <Field libelle="Nom de la catégorie" maxLength={30} value={valeur} placeholder="Cuisine, vélo, apéro…" onChange={(e) => onChange(e.target.value)} />}
    </>
  )
}
