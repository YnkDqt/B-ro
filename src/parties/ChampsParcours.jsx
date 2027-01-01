import { Field, Question } from '../ui/atomes.jsx'
import { enMetres } from './course.js'

/** Le parcours d'une course, tout facultatif. champs : { lieu, distance, deniv } (textes) ; allure : voir course.js. */
export function ChampsParcours({ champs, allure, onChange }) {
  const champ = (cle) => ({ value: champs[cle] ?? '', onChange: (e) => onChange({ ...champs, [cle]: e.target.value }) })
  const metres = enMetres(allure)
  return (
    <Question titre="Quel parcours ? (facultatif)">
      <Field libelle="Son nom" maxLength={40} placeholder="Le tour du lac" {...champ('lieu')} />
      <div className="duo">
        <Field libelle={metres ? 'Distance (m)' : 'Distance (km)'} inputMode="decimal" maxLength={8} placeholder={metres ? '400' : '10'} {...champ('distance')} />
        {!metres && <Field libelle="Montée (m D+)" inputMode="numeric" maxLength={6} placeholder="250" {...champ('deniv')} />}
      </div>
      <p className="discret">Avec la distance, l’app donne aussi {allure === 'kmh' ? 'la vitesse' : 'l’allure'} de chacun.</p>
    </Question>
  )
}
