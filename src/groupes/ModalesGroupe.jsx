import { useState } from 'react'
import { creerGroupe, rejoindreGroupe } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Field, Modal } from '../ui/atomes.jsx'
import { normaliserCode } from './invitation.js'

/** Fenêtre à un champ : créer un groupe ou rejoindre avec un code. */
function ModaleUnChamp({ ouvert, titre, libelle, libelleBouton, action, onFini, onFermer, ...champ }) {
  const [valeur, setValeur] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function valider(e) {
    e.preventDefault()
    setOccupe(true)
    const { data, erreur: err, message } = await action(valeur)
    setOccupe(false)
    if (message || err) return setErreur(message ?? messageErreur(err))
    setValeur('')
    setErreur(null)
    onFini(data)
  }

  return (
    <Modal ouvert={ouvert} titre={titre} onFermer={onFermer}>
      <form onSubmit={valider} className="pile" noValidate>
        <Field libelle={libelle} {...champ} value={valeur} onChange={(e) => setValeur(e.target.value)} erreur={erreur} />
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe}>{occupe ? 'Un instant…' : libelleBouton}</Btn>
        </div>
      </form>
    </Modal>
  )
}

export function ModaleCreerGroupe(props) {
  return (
    <ModaleUnChamp {...props} titre="Créer un groupe" libelle="Nom du groupe" placeholder="Les mardis babyfoot" maxLength={40}
      libelleBouton="Créer" action={async (nom) => {
        const n = nom.trim()
        if (n.length < 2 || n.length > 40) return { message: 'Entre 2 et 40 caractères.' }
        return creerGroupe(n)
      }} />
  )
}

export function ModaleRejoindre(props) {
  return (
    <ModaleUnChamp {...props} titre="Rejoindre un groupe" libelle="Code ou lien d’invitation" libelleBouton="Rejoindre"
      action={async (texte) => {
        const code = normaliserCode(texte)
        if (!code) return { message: 'Code incomplet.' }
        return rejoindreGroupe(code)
      }} />
  )
}
