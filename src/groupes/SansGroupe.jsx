import { useState } from 'react'
import { creerGroupe } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'
import { ModaleRejoindre } from './ModalesGroupe.jsx'

/** Premier pas : nommer sa bande, ou rejoindre celle d'un pote. */
export function SansGroupe({ onChange }) {
  const [nom, setNom] = useState('')
  const [rejoindre, setRejoindre] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction(onChange)

  function creer(e) {
    e.preventDefault()
    const n = nom.trim()
    if (n.length < 2) return setErreur('Écris un nom de 2 caractères au moins.')
    agir(creerGroupe(n))
  }
  return (
    <div className="page">
      <h1>Votre bande, elle s’appelle comment ?</h1>
      <form className="pile" noValidate onSubmit={creer}>
        <Field libelle="Nom du groupe" maxLength={40} value={nom} placeholder="Les mardis babyfoot" onChange={(e) => { setErreur(null); setNom(e.target.value) }} />
        <Erreur>{erreur}</Erreur>
        <Btn type="submit" variante="primaire" disabled={occupe}>C’est parti</Btn>
      </form>
      <Btn onClick={() => setRejoindre(true)}>J’ai reçu un code ou un lien</Btn>
      <ModaleRejoindre ouvert={rejoindre} onFermer={() => setRejoindre(false)} onFini={onChange} />
    </div>
  )
}
