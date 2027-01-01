import { useState } from 'react'
import { Compteurs } from '../parties/saisies/Compteurs.jsx'
import { SaisieBowling, SaisieMolkky } from '../parties/saisies/Lancers.jsx'
import { SaisieX01 } from '../parties/saisies/X01.jsx'
import { SaisieYams } from '../parties/saisies/Yams.jsx'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'
import { nomCible } from './regles.js'

const DES_PARTIES = { x01: SaisieX01, bowling: SaisieBowling, yams: SaisieYams, molkky: SaisieMolkky }
const COUPS_MAX = 8

const Nombres = ({ valeurs, jouer }) => (
  <div className="touches touches--4">{valeurs.map((n) => <button key={n} type="button" className="touche" onClick={() => jouer({ n })}>{n}</button>)}</div>
)
const RateTouche = ({ jouer, oui }) => (
  <div className="touches touches--3">
    <button type="button" className="touche" onClick={() => jouer({ n: 0 })}>Raté</button>
    <button type="button" className="touche touche--ok touche--double" onClick={() => jouer({ n: 1 })}>{oui}</button>
  </div>
)

/** Le score s'écrit une fois la partie jouée, avec ou sans espaces. */
function Score({ exercice, jouer }) {
  const [texte, setTexte] = useState('')
  const [erreur, setErreur] = useState(null)
  function valider(e) {
    e.preventDefault()
    if (!texte) return setErreur('Écris ton score.')
    jouer({ n: Number(texte) })
  }
  return (
    <form className="pile" noValidate onSubmit={valider}>
      <p className="discret">{exercice.aide}</p>
      <Field libelle={exercice.question} inputMode="numeric" autoComplete="off" value={texte ? Number(texte).toLocaleString('fr-FR') : ''} onChange={(e) => { setErreur(null); setTexte(e.target.value.replace(/\D/g, '').slice(0, 12)) }} />
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire">Valider</Btn>
    </form>
  )
}

/** Ce qu'on touche pendant la séance, selon l'exercice. s : la séance déroulée. */
export function Saisie({ exercice, s, moi, jouer }) {
  const camps = [{ nom: 'Toi', joueur: moi, joueurs: [moi] }]
  const chiffre = (nom, valeur, dessous) => <Compteurs camps={[{ nom, joueur: moi }]} valeurs={[valeur]} tour={0} dessous={[dessous]} />
  if (s.partie) {
    const DeLaPartie = DES_PARTIES[s.partie.moteur]
    return <DeLaPartie partie={s.partie} etat={s.etat} camps={camps} jouer={jouer} />
  }
  switch (exercice.type) {
    case 'doubles': return (
      <>
        {chiffre('Vise le double', nomCible(s.cible), `${s.touches} touchés sur ${s.fleches} fléchettes`)}
        <p>Combien de tes 3 fléchettes dedans ?</p>
        <Nombres valeurs={[0, 1, 2, 3]} jouer={jouer} />
      </>
    )
    case 'cadran': return <>{chiffre('Vise', nomCible(s.cible), `${s.fleches} fléchettes lancées`)}<RateTouche oui="Touché" jouer={jouer} /></>
    case 'essais': return (
      <>
        {chiffre('Réussis', s.touches, `Essai ${s.fleches + 1} sur ${exercice.n}`)}
        <p>{exercice.aide}</p>
        <RateTouche oui="Réussi" jouer={jouer} />
      </>
    )
    case 'pistes': return (
      <>
        {chiffre(`Piste ${s.fleches + 1} sur ${exercice.n}`, s.score, 'coups en tout')}
        <p>Combien de coups sur cette piste ?</p>
        <Nombres valeurs={Array.from({ length: COUPS_MAX }, (_, i) => i + 1)} jouer={jouer} />
      </>
    )
    default: return <Score exercice={exercice} jouer={jouer} />
  }
}
