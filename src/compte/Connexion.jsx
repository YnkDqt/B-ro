import { useState } from 'react'
import { demanderCode, verifierCode } from '../noyau/auth.js'
import { codeComplet, emailValide, messageErreurAuth, normaliserCode, normaliserEmail } from '../noyau/saisie.js'
import { Btn, Field } from '../ui/atomes.jsx'

/** Connexion sans mot de passe : e-mail, puis code à 6 chiffres reçu par e-mail. */
export function Connexion() {
  const [etape, setEtape] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function envoyer(e) {
    e.preventDefault()
    if (!emailValide(email)) return setErreur('Adresse e-mail invalide.')
    setOccupe(true)
    setErreur(null)
    const err = await demanderCode(email)
    setOccupe(false)
    if (err) return setErreur(messageErreurAuth(err))
    setEtape('code')
  }

  async function verifier(e) {
    e.preventDefault()
    if (!codeComplet(code)) return setErreur('Le code fait 6 chiffres.')
    setOccupe(true)
    setErreur(null)
    const err = await verifierCode(email, code)
    setOccupe(false)
    if (err) setErreur(messageErreurAuth(err))
    // Succès : useSession reçoit la nouvelle session et l'app bascule seule.
  }

  return (
    <div className="accueil">
      <div className="accueil__boite">
        <span className="logo">B<span>/</span>ro</span>
        {etape === 'email' ? (
          <form onSubmit={envoyer} className="accueil__boite" noValidate>
            <p className="discret">Entre ton adresse : tu reçois un code à 6 chiffres. Accès sur invitation.</p>
            <Field libelle="Adresse e-mail" type="email" autoComplete="email" inputMode="email" value={email}
              onChange={(e) => setEmail(e.target.value)} erreur={erreur} required />
            <Btn type="submit" variante="primaire" plein disabled={occupe}>{occupe ? 'Envoi…' : 'Recevoir un code'}</Btn>
          </form>
        ) : (
          <form onSubmit={verifier} className="accueil__boite code-saisie" noValidate>
            <p className="discret">Code envoyé à <b>{normaliserEmail(email)}</b>. Regarde aussi les indésirables.</p>
            <Field libelle="Code reçu" inputMode="numeric" autoComplete="one-time-code" value={code}
              onChange={(e) => setCode(normaliserCode(e.target.value))} erreur={erreur} required />
            <Btn type="submit" variante="primaire" plein disabled={occupe || !codeComplet(code)}>{occupe ? 'Vérification…' : 'Se connecter'}</Btn>
            <Btn plein onClick={() => { setEtape('email'); setCode(''); setErreur(null) }}>Changer d’adresse</Btn>
          </form>
        )}
      </div>
    </div>
  )
}
