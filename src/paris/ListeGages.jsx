import { useState } from 'react'
import { ajouterGage, retirerGage } from '../noyau/base-ambiance.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Tuile } from '../ui/atomes.jsx'
import { IDEES } from './enjeux.js'

/** Les gages écrits par le groupe : en ajouter, en prendre parmi les idées, en retirer. */
export function ListeGages({ app }) {
  const { groupe, donnees, recharger } = app
  const [texte, setTexte] = useState('')
  const { agir, erreur, setErreur, occupe } = useAction(() => { setTexte(''); recharger() })
  const gages = donnees.ideesGages
  const idees = IDEES.filter((i) => !gages.some((g) => g.texte.toLowerCase() === i.toLowerCase()))
  return (
    <div className="pile">
      <div>
        {gages.map((g) => (
          <div key={g.id} className="ligne">
            <span className="ligne__libelle">{g.texte}</span>
            <button type="button" className="croix" aria-label={`Retirer : ${g.texte}`} disabled={occupe} onClick={() => agir(retirerGage(g.id))}>✕</button>
          </div>
        ))}
      </div>
      <form className="pile" onSubmit={(e) => { e.preventDefault(); agir(ajouterGage(groupe.id, texte)) }}>
        <Field libelle="Ton gage" maxLength={140} placeholder="Faire le café demain matin" value={texte} onChange={(e) => { setErreur(null); setTexte(e.target.value) }} />
        <Btn type="submit" disabled={occupe || texte.trim().length < 2}>Ajouter</Btn>
      </form>
      <Erreur>{erreur}</Erreur>
      {idees.length > 0 && (
        <>
          <span className="discret">Des idées, touche pour les prendre :</span>
          <div className="rangee">{idees.map((i) => <Tuile key={i} titre={i} disabled={occupe} onClick={() => agir(ajouterGage(groupe.id, i))} />)}</div>
        </>
      )}
    </div>
  )
}
