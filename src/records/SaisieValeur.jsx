import { Field } from '../ui/atomes.jsx'

const nettoyer = (t) => t.replace(/[^\d.,\s]/g, '').slice(0, 12)

/** Une marque : trois grandes cases pour un temps, une pour un nombre. champs : { h, m, s } ou { n }. */
export function SaisieValeur({ record, champs, onChange }) {
  const champ = (cle, libelle) => (
    <Field geant libelle={libelle} inputMode="decimal" placeholder="0" autoComplete="off" value={champs[cle] ?? ''}
      onChange={(e) => onChange({ ...champs, [cle]: nettoyer(e.target.value) })} />
  )
  if (record.unite === 'points') return champ('n', record.suffixe ? `Combien ? (${record.suffixe})` : 'Combien ?')
  return <div className="duo">{champ('h', 'Heures')}{champ('m', 'Minutes')}{champ('s', 'Secondes')}</div>
}
