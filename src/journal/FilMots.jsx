import { useState } from 'react'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { effacerMot } from '../noyau/base-annee.js'
import { ilYA } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Tuile } from '../ui/atomes.jsx'
import { Icone } from '../ui/icones.jsx'
import { mesPhrases } from './chambrage.js'

/** Les mots laissés quelque part, et de quoi en écrire un : d'un geste (phrases prêtes, et les miennes déjà écrites) ou à la main. vise : je peux les effacer ; envoyer : (texte) → appel, null pour lire seulement. */
export function FilMots({ app, mots, vise, titre, prets, max = 140, envoyer }) {
  const { groupe, userId, donnees, recharger } = app
  const [texte, setTexte] = useState('')
  const { agir, erreur, setErreur, occupe } = useAction(() => { setTexte(''); recharger() })
  const dire = (t) => (t.trim().length < 2 ? setErreur('Écris au moins 2 caractères.') : agir(envoyer(t.trim())))
  const efface = vise || groupe.membres.some((m) => m.user_id === userId && m.role === 'proprietaire')

  return (
    <div className="pile">
      {mots.map((m) => {
        const auteur = groupe.joueurs.find((j) => j.user_id === m.auteur)
        return (
          <div key={m.id} className="ligne">
            <LienJoueur joueur={auteur} app={app} />
            <span className="ligne__libelle"><b>{m.texte}</b><br /><span className="discret petit">{auteur?.nom ?? 'Quelqu’un'}, {ilYA(m.cree_le)}</span></span>
            {(efface || m.auteur === userId) && <button type="button" className="croix" aria-label="Effacer ce mot" disabled={occupe} onClick={() => agir(effacerMot(m.id))}><Icone nom="fermer" /></button>}
          </div>
        )
      })}
      {envoyer && !groupe.archive_le && (
        <>
          {titre && <span className="fort">{titre}</span>}
          <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); dire(texte) }}>
            <Field libelle="Écris le tien" maxLength={max} autoComplete="off" value={texte} onChange={(e) => { setErreur(null); setTexte(e.target.value) }} />
            {texte && <Btn type="submit" variante="primaire" disabled={occupe}>Envoyer</Btn>}
          </form>
          <div className="rangee">{[...mesPhrases(donnees.mots, userId, prets, max), ...prets].map((t) => <Tuile key={t} titre={t} disabled={occupe} onClick={() => dire(t)} />)}</div>
        </>
      )}
      <Erreur>{erreur}</Erreur>
    </div>
  )
}
