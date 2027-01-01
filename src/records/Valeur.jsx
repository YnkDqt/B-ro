import { afficherValeur } from './valeurs.js'

/** Une marque en gros chiffres, son unité en petit à côté. */
export function Valeur({ valeur, record }) {
  return <span className="gros">{afficherValeur(valeur, { unite: record?.unite })}{record?.unite === 'points' && record.suffixe && <small className="unite">{'\u00a0'}{record.suffixe}</small>}</span>
}
