import { useId } from 'react'
import { parCategorie } from './catalogue.js'

/** Liste déroulante : jeux et records du groupe, idées comprises. */
export function ChoixActivite({ jeux = [], records, valeur, onChange, libelle }) {
  const id = useId()
  const option = (x) => <option key={x.id} value={x.id}>{x.nom}</option>
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      <select id={id} className="select" value={valeur} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choisir…</option>
        {jeux.length > 0 && <optgroup label="Un match">{jeux.map(option)}</optgroup>}
        {parCategorie(records).map((g) => <optgroup key={g.nom} label={g.nom}>{g.records.map(option)}</optgroup>)}
      </select>
    </div>
  )
}
