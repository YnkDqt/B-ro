import { Field } from '../ui/atomes.jsx'
import { afficherValeur, estTrail, trailSaisi } from './valeurs.js'

const nettoyer = (t) => t.replace(/[^\d.,\s]/g, '').slice(0, 12)

/** Une marque : trois grandes cases pour un temps, une pour un nombre, deux pour un trail. champs : { h, m, s }, { n } ou { km, deniv }. */
export function SaisieValeur({ record, champs, onChange }) {
  const champ = (cle, libelle) => (
    <Field geant libelle={libelle} inputMode="decimal" placeholder="0" autoComplete="off" value={champs[cle] ?? ''}
      onChange={(e) => onChange({ ...champs, [cle]: nettoyer(e.target.value) })} />
  )
  if (estTrail(record)) {
    const marque = trailSaisi(champs)
    return (
      <div className="pile">
        <div className="duo">{champ('km', 'Distance (km)')}{champ('deniv', 'Montée (m D+)')}</div>
        <p className="discret">{marque ? `Ça fait ${afficherValeur(marque.valeur, record)}. ` : ''}100 m de montée comptent comme 1 km de plus.</p>
      </div>
    )
  }
  if (record.unite === 'points') return champ('n', record.suffixe ? `Combien ? (${record.suffixe})` : 'Combien ?')
  return <div className="duo">{champ('h', 'Heures')}{champ('m', 'Minutes')}{champ('s', 'Secondes')}</div>
}
