import { useState } from 'react'
import { creerGroupe } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Field, Modal } from '../ui/atomes.jsx'
import { normaliserCode } from './invitation.js'
import { RejoindreParLien } from './RejoindreParLien.jsx'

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

/** Le code, puis le même écran que par lien : quel groupe, au nom de qui. */
export function ModaleRejoindre({ ouvert, onFermer, onFini }) {
  const [code, setCode] = useState(null)
  if (ouvert && code) return <RejoindreParLien code={code} onFini={(id) => { setCode(null); if (id) onFini(id); else onFermer() }} />
  return (
    <ModaleUnChamp ouvert={ouvert} onFermer={onFermer} onFini={setCode} titre="Rejoindre un groupe" libelle="Code ou lien d’invitation" libelleBouton="Continuer"
      action={async (texte) => {
        const lu = normaliserCode(texte)
        return lu ? { data: lu } : { message: 'Code incomplet.' }
      }} />
  )
}
