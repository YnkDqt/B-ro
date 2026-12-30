import { useState } from 'react'
import { Btn, Modal } from '../../ui/atomes.jsx'
import { CASES_YAMS, totalYams } from '../moteurs/lancers.js'
import { Compteurs } from './Compteurs.jsx'

/** Yams : on touche une case, puis la valeur. Les autres feuilles restent visibles. */
export function SaisieYams({ etat, camps, jouer }) {
  const [ouverte, setOuverte] = useState(null)
  const moi = etat.camps[etat.tour]
  const totaux = etat.camps.map(totalYams)
  const case_ = CASES_YAMS.find((c) => c.id === ouverte)
  const poser = (v, prime = false) => { setOuverte(null); jouer({ k: ouverte, v, prime }) }
  // Yams supplémentaire : 100 de prime, et la case se remplit avec la somme des 5 dés identiques (ou la valeur fixe).
  const encore = moi.cases.yams === 50 && case_ && case_.id !== 'yams'

  return (
    <>
      <Compteurs camps={camps} valeurs={totaux.map((t) => t.total)} tour={etat.fini ? null : etat.tour}
        dessous={totaux.map((t) => (t.bonus ? 'Bonus gagné' : `Haut ${t.haut} sur 63`))} />
      {!etat.fini && <p>{camps[etat.tour].nom} : touche la case à remplir.</p>}
      <div className="defile">
        <table className="tableau tableau--yams">
          <thead><tr><th scope="col">Case</th>{camps.map((c) => <th key={c.nom} scope="col">{c.nom}</th>)}</tr></thead>
          <tbody>
            {CASES_YAMS.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.nom}</th>
                {etat.camps.map((x, i) => (
                  <td key={camps[i].nom}>
                    {x.cases[c.id] ?? (i === etat.tour && !etat.fini
                      ? <button type="button" className="touche" aria-label={`Remplir ${c.nom}`} onClick={() => setOuverte(c.id)}>+</button> : '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal ouvert={Boolean(case_)} titre={case_?.nom} onFermer={() => setOuverte(null)} actions={<Btn onClick={() => setOuverte(null)}>Retour</Btn>}>
        {case_?.aide && <p className="discret">Écris la {case_.aide}.</p>}
        <div className="touches touches--4">{case_?.valeurs.map((v) => <button key={v} type="button" className="touche" onClick={() => poser(v)}>{v || 'Zéro'}</button>)}</div>
        {encore && (
          <>
            <p>C’est encore un yams ? Touche la valeur avec la prime de 100 :</p>
            <div className="touches touches--4">{case_.valeurs.filter(Boolean).map((v) => <button key={v} type="button" className="touche" onClick={() => poser(v, true)}>{v} + 100</button>)}</div>
          </>
        )}
      </Modal>
    </>
  )
}
