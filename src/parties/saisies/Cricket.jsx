import { useState } from 'react'
import { Btn, Choix } from '../../ui/atomes.jsx'
import { CIBLES } from '../moteurs/flechettes.js'
import { Compteurs } from './Compteurs.jsx'

const MULTI = [{ id: 1, nom: 'Simple' }, { id: 2, nom: 'Double' }, { id: 3, nom: 'Triple' }]
const MARQUES = ['', '/', 'X', '●']
const nomCible = (v) => (v === 25 ? 'Bull' : String(v))
const nomJet = ([v, m]) => (v === 0 ? 'raté' : `${['', 'double ', 'triple '][m - 1]}${nomCible(v)}`)

/** Cricket : on touche chaque fléchette, le tableau se remplit. */
export function SaisieCricket({ etat, camps, jouer }) {
  const [jets, setJets] = useState([])
  const [multi, setMulti] = useState(1)
  const lancer = (v) => {
    const suite = [...jets, [v, v === 0 ? 1 : v === 25 ? Math.min(multi, 2) : multi]]
    setMulti(1)
    if (suite.length < 3) return setJets(suite)
    setJets([])
    jouer({ f: suite })
  }
  return (
    <>
      <Compteurs camps={camps} valeurs={etat.camps.map((c) => c.points)} tour={etat.fini ? null : etat.tour} />
      <table className="tableau">
        <thead><tr><th scope="col">Cible</th>{camps.map((c) => <th key={c.nom} scope="col">{c.nom}</th>)}</tr></thead>
        <tbody>
          {CIBLES.map((v) => (
            <tr key={v}><th scope="row">{nomCible(v)}</th>{etat.camps.map((c, i) => <td key={camps[i].nom} aria-label={`${c.marques[v]} sur 3`}>{MARQUES[c.marques[v]]}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {!etat.fini && (
        <>
          <p aria-live="polite">Fléchette {jets.length + 1} sur 3{jets.length > 0 && ` : ${jets.map(nomJet).join(', ')}`}</p>
          <Choix libelle="Simple, double ou triple" options={MULTI} valeur={multi} onChange={setMulti} />
          <div className="touches touches--4">
            {CIBLES.map((v) => <button key={v} type="button" className="touche" onClick={() => lancer(v)}>{nomCible(v)}</button>)}
            <button type="button" className="touche" onClick={() => lancer(0)}>Raté</button>
          </div>
          {jets.length > 0 && <Btn onClick={() => setJets(jets.slice(0, -1))}>Effacer cette fléchette</Btn>}
        </>
      )}
    </>
  )
}
