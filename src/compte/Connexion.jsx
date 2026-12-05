import { useState } from 'react'
import { creerCompte, seConnecter } from '../noyau/auth.js'
import { emailValide, erreurMotDePasse, messageErreurAuth } from '../noyau/saisie.js'
import { Btn, Field } from '../ui/atomes.jsx'
import { captchaActif } from '../noyau/captcha.js'
import { Captcha } from './Captcha.jsx'

/** Connexion par e-mail et mot de passe, ou création de compte. */
export function Connexion() {
  const [mode, setMode] = useState('connexion')
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [voir, setVoir] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const [jeton, setJeton] = useState(null)
  const [tour, setTour] = useState(0)
  const creation = mode === 'creation'

  async function valider(e) {
    e.preventDefault()
    if (!emailValide(email)) return setErreur('Adresse e-mail invalide.')
    const msgMdp = creation ? erreurMotDePasse(mdp) : (mdp ? null : 'Entre ton mot de passe.')
    if (msgMdp) return setErreur(msgMdp)
    if (captchaActif && !jeton) return setErreur('Attends la fin de la vérification anti-robot.')
    setOccupe(true)
    setErreur(null)
    const err = creation ? await creerCompte(email, mdp, jeton) : await seConnecter(email, mdp, jeton)
    setOccupe(false)
    // Un jeton ne sert qu'une fois : nouvelle vérification après chaque essai.
    setJeton(null)
    setTour((t) => t + 1)
    if (err) setErreur(messageErreurAuth(err))
    // Succès : useSession reçoit la nouvelle session et l'app bascule seule.
  }

  function basculer() {
    setMode(creation ? 'connexion' : 'creation')
    setErreur(null)
  }

  return (
    <div className="accueil">
      <form onSubmit={valider} className="accueil__boite" noValidate>
        <span className="logo">B<span>/</span>ro</span>
        <h1>{creation ? 'Créer ton compte' : 'Connexion'}</h1>
        <Field libelle="Adresse e-mail" type="email" autoComplete="email" inputMode="email" value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <Field libelle="Mot de passe" type={voir ? 'text' : 'password'} autoComplete={creation ? 'new-password' : 'current-password'}
          aide={creation ? '8 caractères au moins. Note-le bien : sans e-mail, pas de récupération automatique.' : undefined}
          value={mdp} onChange={(e) => setMdp(e.target.value)} />
        <Btn onClick={() => setVoir((v) => !v)} aria-pressed={voir}>{voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}</Btn>
        <Captcha tour={tour} onJeton={setJeton} onEchec={() => setErreur('Vérification anti-robot indisponible. Vérifie ta connexion.')} />
        {erreur && <p className="ko" role="alert">{erreur}</p>}
        <Btn type="submit" variante="primaire" plein disabled={occupe}>
          {occupe ? 'Un instant…' : creation ? 'Créer mon compte' : 'Se connecter'}
        </Btn>
        <Btn plein onClick={basculer}>{creation ? 'J’ai déjà un compte' : 'Créer un compte'}</Btn>
        {!creation && <p className="discret">Mot de passe oublié ? Demande à Ynk de le réinitialiser.</p>}
      </form>
    </div>
  )
}
