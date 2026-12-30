import { useId, useState } from 'react'
import { modifierDiscipline } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'
import { jeuEnBase } from './jeuEnBase.js'

const MAX = 2000

/** Écrire les règles du groupe pour ce jeu. */
export function ReglesMaison({ jeu, app, onFermer, onFini }) {
  const id = useId()
  const [texte, setTexte] = useState(jeu.regles ?? '')
  const { agir, erreur, occupe } = useAction((jeuId) => { app.recharger(); onFini?.(jeuId); onFermer() })

  async function enregistrer() {
    const { id: jeuId, message } = await jeuEnBase(app.groupe, jeu)
    if (message) return { erreur: { message } }
    const { erreur: err } = await modifierDiscipline(jeuId, { regles: texte.trim() || null })
    return { data: jeuId, erreur: err }
  }
  return (
    <Modal ouvert titre="Nos règles" onFermer={onFermer}
      actions={<><Btn onClick={onFermer}>Retour</Btn><Btn variante="primaire" disabled={occupe} onClick={() => agir(enregistrer())}>Enregistrer</Btn></>}>
      <div className="champ">
        <label htmlFor={id}>Ce que vous avez décidé pour {jeu.nom}</label>
        <textarea id={id} rows={7} maxLength={MAX} value={texte} placeholder="La gamelle compte double. Pas de demi." onChange={(e) => setTexte(e.target.value)} />
        <span className="champ__aide">Tout le groupe les voit et peut les changer.</span>
      </div>
      <Erreur>{erreur}</Erreur>
    </Modal>
  )
}
