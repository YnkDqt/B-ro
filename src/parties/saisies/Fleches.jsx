import { useState } from 'react'
import { Choix } from '../../ui/atomes.jsx'
import { nomFleche } from '../moteurs/flechettes.js'

const MULTI = [{ id: 1, nom: 'Simple' }, { id: 2, nom: 'Double' }, { id: 3, nom: 'Triple' }]

/** Saisir une fléchette : simple, double ou triple, puis le numéro. volee : celles déjà lancées ce tour. */
export function Fleches({ numeros, volee, onLancer }) {
  const [multi, setMulti] = useState(1)
  const lancer = (v, m) => { setMulti(1); onLancer([v, m]) }
  return (
    <>
      <div className="fleches" aria-live="polite" aria-label="Fléchettes de ce tour">
        {[0, 1, 2].map((i) => <span key={i} className={`fleche${volee[i] ? ' fleche--lancee' : ''}`}>{volee[i] ? nomFleche(volee[i]) : i + 1}</span>)}
      </div>
      <div className="multi"><Choix libelle="Simple, double ou triple" options={MULTI} valeur={multi} onChange={setMulti} /></div>
      <div className={`touches touches--${numeros.length > 6 ? 5 : 3}`}>
        {numeros.map((n) => <button key={n} type="button" className="touche" onClick={() => lancer(n, multi)}>{n}</button>)}
      </div>
      <div className="touches touches--3">
        <button type="button" className="touche" onClick={() => lancer(25, 1)}>25</button>
        <button type="button" className="touche" onClick={() => lancer(25, 2)}>Bull</button>
        <button type="button" className="touche" onClick={() => lancer(0, 1)}>Raté</button>
      </div>
    </>
  )
}
