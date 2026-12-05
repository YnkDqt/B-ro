import { useState } from 'react'
import { enregistrerPseudo } from '../noyau/base.js'
import { PSEUDO_MAX, erreurPseudo, normaliserPseudo } from '../noyau/saisie.js'
import { Btn, Field } from '../ui/atomes.jsx'

/** Formulaire de pseudo : première connexion et Profil. */
export function ChoixPseudo({ userId, pseudoActuel = '', onEnregistre, libelleBouton = 'Enregistrer' }) {
  const [pseudo, setPseudo] = useState(pseudoActuel)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function valider(e) {
    e.preventDefault()
    const msg = erreurPseudo(pseudo)
    if (msg) return setErreur(msg)
    setOccupe(true)
    const { profil, erreur: err } = await enregistrerPseudo(userId, normaliserPseudo(pseudo))
    setOccupe(false)
    if (err) return setErreur('Enregistrement impossible, réessaie.')
    setErreur(null)
    onEnregistre(profil)
  }

  return (
    <form onSubmit={valider} className="accueil__boite" noValidate>
      <Field libelle="Pseudo" aide="Visible par ton groupe." maxLength={PSEUDO_MAX} autoComplete="nickname" value={pseudo}
        onChange={(e) => setPseudo(e.target.value)} erreur={erreur} />
      <Btn type="submit" variante="primaire" plein disabled={occupe}>{occupe ? 'Enregistrement…' : libelleBouton}</Btn>
    </form>
  )
}
