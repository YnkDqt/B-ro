import { useState } from 'react'
import { changerMotDePasse } from '../noyau/auth.js'
import { erreurMotDePasse, messageErreurAuth } from '../noyau/saisie.js'
import { Btn, Card, Field } from '../ui/atomes.jsx'

export function ChangerMotDePasse() {
  const [mdp, setMdp] = useState('')
  const [message, setMessage] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function valider(e) {
    e.preventDefault()
    const msg = erreurMotDePasse(mdp)
    if (msg) return setMessage({ ok: false, texte: msg })
    setOccupe(true)
    const err = await changerMotDePasse(mdp)
    setOccupe(false)
    setMessage(err ? { ok: false, texte: messageErreurAuth(err) } : { ok: true, texte: 'Mot de passe changé.' })
    if (!err) setMdp('')
  }

  return (
    <Card titre="Mot de passe">
      <form onSubmit={valider} className="pile" noValidate>
        <Field libelle="Nouveau mot de passe" type="password" autoComplete="new-password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
        {message && <p className={message.ok ? undefined : 'ko'} role="status">{message.texte}</p>}
        <Btn type="submit" disabled={occupe}>{occupe ? 'Un instant…' : 'Changer le mot de passe'}</Btn>
      </form>
    </Card>
  )
}
