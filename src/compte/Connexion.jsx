import { useState } from 'react'
import { creerCompte, seConnecter } from '../noyau/auth.js'
import { emailValide, erreurMotDePasse, messageErreurAuth } from '../noyau/saisie.js'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'

/** Connexion par e-mail et mot de passe, ou création de compte (proposée d'abord à qui arrive par une invitation). */
export function Connexion({ invite }) {
  const [mode, setMode] = useState(invite ? 'creation' : 'connexion')
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [voir, setVoir] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const creation = mode === 'creation'

  async function valider(e) {
    e.preventDefault()
    if (!emailValide(email)) return setErreur('Adresse e-mail invalide.')
    const msgMdp = creation ? erreurMotDePasse(mdp) : (mdp ? null : 'Entre ton mot de passe.')
    if (msgMdp) return setErreur(msgMdp)
    setOccupe(true)
    setErreur(null)
    const err = creation ? await creerCompte(email, mdp) : await seConnecter(email, mdp)
    setOccupe(false)
    if (err) setErreur(messageErreurAuth(err))
    // Succès : useSession reçoit la nouvelle session et l'app bascule seule.
  }

  function basculer() {
    setMode(creation ? 'connexion' : 'creation')
    setErreur(null)
  }

  return (
    <form onSubmit={valider} className="pile" noValidate>
      <h1>{creation ? 'Créer ton compte' : 'Te revoilà'}</h1>
      <Field libelle="Adresse e-mail" type="email" autoComplete="email" inputMode="email" value={email}
        onChange={(e) => setEmail(e.target.value)} />
      <Field libelle="Mot de passe" type={voir ? 'text' : 'password'} autoComplete={creation ? 'new-password' : 'current-password'}
        aide={creation ? '8 caractères au moins. Note-le bien : l’app n’envoie pas d’e-mail pour le retrouver.' : undefined}
        value={mdp} onChange={(e) => setMdp(e.target.value)} />
      <Btn variante="lien" onClick={() => setVoir((v) => !v)} aria-pressed={voir}>{voir ? 'Masquer le mot de passe' : 'Voir le mot de passe'}</Btn>
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire" disabled={occupe}>{occupe ? 'Un instant…' : creation ? 'Créer mon compte' : 'Entrer'}</Btn>
      <Btn onClick={basculer}>{creation ? 'J’ai déjà un compte' : 'Créer un compte'}</Btn>
      {!creation && <p className="discret petit">Mot de passe oublié ? Demande à Ynk de le réinitialiser.</p>}
    </form>
  )
}
