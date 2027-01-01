import { Btn, Tuile } from '../ui/atomes.jsx'
import { monter, poser } from './calcul.js'

/** Des places à remplir en touchant les équipes dans l'ordre. debut : numéro de la première place ; prises : équipes déjà rangées ailleurs. */
export function Places({ libelle, equipes, prises = [], choix, debut = 1, onChange }) {
  const restantes = equipes.filter((e) => !choix.includes(e) && !prises.includes(e))
  const plein = !choix.includes('')
  return (
    <div className="pile">
      <ol className="places" aria-label={libelle}>
        {choix.map((e, i) => (
          <li key={i} className={`place${e ? '' : ' place--vide'}`}>
            <span className="gros">{debut + i}</span>
            <b>{e || (choix.indexOf('') === i ? 'Touche une équipe' : '')}</b>
            {e && i > 0 && <Btn variante="lien" aria-label={`Monter ${e}`} onClick={() => onChange(monter(choix, i))}>Monter</Btn>}
            {e && <Btn variante="lien" aria-label={`Retirer ${e}`} onClick={() => onChange(poser(choix, e))}>Retirer</Btn>}
          </li>
        ))}
      </ol>
      {!plein && (
        <div className="rangee" role="group" aria-label={`Équipes : ${libelle}`}>
          {restantes.map((e) => <Tuile key={e} titre={e} onClick={() => onChange(poser(choix, e))} />)}
        </div>
      )}
    </div>
  )
}
