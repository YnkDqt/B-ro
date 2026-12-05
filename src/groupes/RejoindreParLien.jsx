import { useState } from 'react'
import { rejoindreGroupe } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Modal } from '../ui/atomes.jsx'

/** Arrivée par un lien d'invitation : on demande confirmation avant de rejoindre. */
export function RejoindreParLien({ code, onFini }) {
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function rejoindre() {
    setOccupe(true)
    const { data, erreur: err } = await rejoindreGroupe(code)
    setOccupe(false)
    if (err) return setErreur(messageErreur(err))
    onFini(data)
  }

  return (
    <Modal ouvert titre="Rejoindre le groupe ?" onFermer={() => onFini(null)}
      actions={(
        <>
          <Btn onClick={() => onFini(null)}>Plus tard</Btn>
          <Btn variante="primaire" onClick={rejoindre} disabled={occupe}>{occupe ? 'Un instant…' : 'Rejoindre'}</Btn>
        </>
      )}>
      <p className="discret">Tu as reçu une invitation (code <span className="chiffre">{code}</span>). Les membres verront ton pseudo et tes résultats.</p>
      {erreur && <p className="ko" role="alert">{erreur}</p>}
    </Modal>
  )
}
