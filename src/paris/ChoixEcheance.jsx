import { Tuile } from '../ui/atomes.jsx'
import { ECHEANCES } from './regles.js'

/** Échéance en trois tuiles (fin de journée) : rapide au pouce, pas de calendrier. */
export function ChoixEcheance({ libelle, valeur, onChange }) {
  return (
    <div className="champ">
      <span>{libelle}</span>
      <div className="choix" role="group" aria-label={libelle}>
        {ECHEANCES.map((e) => <Tuile key={e.id} titre={e.libelle} actif={valeur === e.id} onClick={() => onChange(e.id)} />)}
      </div>
    </div>
  )
}
