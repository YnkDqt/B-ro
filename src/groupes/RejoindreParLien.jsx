import { useEffect, useState } from 'react'
import { apercuInvitation, rejoindreGroupe } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'
import { contenuProfil } from './profil.js'

/** Arrivée par un lien d'invitation : quel groupe, et au nom de qui. Rien ne se passe sans confirmation. */
export function RejoindreParLien({ code, onFini }) {
  const [lu, setLu] = useState(null)
  const { agir, erreur, occupe } = useAction(onFini)
  useEffect(() => {
    let actif = true
    apercuInvitation(code).then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [code])
  const invite = lu?.data
  const entrer = (sansProfil) => agir(rejoindreGroupe(code, sansProfil))
  const auNomDe = invite?.pote && !invite.membre

  return (
    <Modal ouvert onFermer={() => onFini(null)}
      titre={!invite ? 'Ton invitation' : auNomDe ? `C’est toi, ${invite.pote} ?` : invite.membre ? `Tu es déjà dans ${invite.groupe}` : `Rejoindre ${invite.groupe} ?`}
      actions={auNomDe ? (
        <>
          <Btn disabled={occupe} onClick={() => entrer(true)}>Non, pas moi</Btn>
          <Btn variante="primaire" disabled={occupe} onClick={() => entrer(false)}>Oui, c’est moi</Btn>
        </>
      ) : (
        <>
          <Btn onClick={() => onFini(null)}>{lu?.erreur ? 'Fermer' : 'Plus tard'}</Btn>
          {invite && <Btn variante="primaire" disabled={occupe} onClick={() => entrer(false)}>{occupe ? 'Un instant…' : invite.membre ? 'Y aller' : 'Rejoindre'}</Btn>}
        </>
      )}>
      {!lu && <p className="discret">Un instant…</p>}
      {auNomDe && (
        <>
          <p>Ce lien pour {invite.groupe} a été fait au nom de {invite.pote}.</p>
          <p className="fort">{contenuProfil(invite)}</p>
          <p className="discret">Si tu dis oui, tout ça devient à toi. Si ce n’est pas toi, tu entres dans le groupe avec ton propre nom, sans rien prendre.</p>
        </>
      )}
      {invite && !auNomDe && !invite.membre && <p className="discret">Les autres verront ton nom et tes matchs.</p>}
      <Erreur>{messageErreur(lu?.erreur) ?? erreur}</Erreur>
    </Modal>
  )
}
