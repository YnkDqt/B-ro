import { CIBLES } from '../moteurs/flechettes.js'
import { Compteurs } from './Compteurs.jsx'
import { Fleches } from './Fleches.jsx'

const MARQUES = ['', '/', 'X', '●']
const NUMEROS = CIBLES.filter((v) => v !== 25)

/** Cricket : on touche chaque fléchette, le tableau se remplit en direct. */
export function SaisieCricket({ partie, etat, camps, jouer }) {
  return (
    <>
      <Compteurs camps={camps} valeurs={etat.camps.map((c) => c.points)} tour={etat.fini ? null : etat.tour} />
      <table className="tableau">
        <thead><tr><th scope="col">Cible</th>{camps.map((c) => <th key={c.nom} scope="col">{c.nom}</th>)}</tr></thead>
        <tbody>
          {CIBLES.map((v) => (
            <tr key={v}><th scope="row">{v === 25 ? 'Bull' : v}</th>{etat.camps.map((c, i) => <td key={camps[i].nom} aria-label={`${c.marques[v]} sur 3`}>{MARQUES[c.marques[v]]}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {!etat.fini && <Fleches key={partie.coups.length} numeros={NUMEROS} volee={etat.volee} onLancer={(d) => jouer({ d })} />}
    </>
  )
}
