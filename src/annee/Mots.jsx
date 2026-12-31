import { useState } from 'react'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { ecrireMot, effacerMot } from '../noyau/base-annee.js'
import { ilYA } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Tuile } from '../ui/atomes.jsx'
import { Icone } from '../ui/icones.jsx'

const TOUT_PRETS = ['Allez !', 'Tu vas le faire.', 'Respect.', 'C’est mal parti.', 'On t’a connu plus motivé.', 'Je paye ma tournée si tu y arrives.']

/** Les mots laissés dans ce groupe sur un objectif ; pour celui d'un pote, de quoi en écrire un d'un geste. */
export function Mots({ objectif, app }) {
  const { groupe, userId, donnees, recharger } = app
  const [texte, setTexte] = useState('')
  const { agir, erreur, setErreur, occupe } = useAction(() => { setTexte(''); recharger() })
  const mien = objectif.user_id === userId
  const mots = donnees.mots.filter((m) => m.objectif_id === objectif.id)
  const envoyer = (t) => (t.trim().length < 2 ? setErreur('Écris au moins 2 caractères.') : agir(ecrireMot(objectif.id, groupe.id, t)))

  return (
    <div className="pile">
      {mots.map((m) => {
        const auteur = groupe.joueurs.find((j) => j.user_id === m.auteur)
        return (
          <div key={m.id} className="ligne">
            <LienJoueur joueur={auteur} app={app} />
            <span className="ligne__libelle"><b>{m.texte}</b><br /><span className="discret petit">{auteur?.nom ?? 'Quelqu’un'}, {ilYA(m.cree_le)}</span></span>
            {(mien || m.auteur === userId) && <button type="button" className="croix" aria-label="Effacer ce mot" disabled={occupe} onClick={() => agir(effacerMot(m.id))}><Icone nom="fermer" /></button>}
          </div>
        )
      })}
      {!mien && !groupe.archive_le && (
        <>
          <span className="fort">Un mot pour l’aider, ou pas ?</span>
          <div className="rangee">{TOUT_PRETS.map((t) => <Tuile key={t} titre={t} disabled={occupe} onClick={() => envoyer(t)} />)}</div>
          <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); envoyer(texte) }}>
            <Field libelle="Ou le tien" maxLength={100} autoComplete="off" value={texte} onChange={(e) => { setErreur(null); setTexte(e.target.value) }} />
            {texte && <Btn type="submit" variante="primaire" disabled={occupe}>Envoyer</Btn>}
          </form>
        </>
      )}
      <Erreur>{erreur}</Erreur>
    </div>
  )
}
