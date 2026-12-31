import { styleJoueur } from '../../ui/couleurs.js'
import { bowling, carreaux, debout, signes } from '../moteurs/lancers.js'
import { Compteurs } from './Compteurs.jsx'

const suite = (n, depart = 0) => Array.from({ length: n - depart + 1 }, (_, i) => i + depart)

export function SaisieMolkky({ etat, camps, jouer }) {
  const dessous = etat.camps.map((c) => (c.dehors ? 'Éliminé' : c.rates ? `${c.rates} raté${c.rates > 1 ? 's' : ''} de suite` : `Encore ${50 - c.points}`))
  return (
    <>
      <Compteurs camps={camps} valeurs={etat.camps.map((c) => c.points)} dessous={dessous} tour={etat.fini ? null : etat.tour} />
      {!etat.fini && (
        <>
          <p>Une quille : son numéro. Plusieurs : le nombre de quilles.</p>
          <div className="touches touches--4">
            {suite(12, 1).map((n) => <button key={n} type="button" className="touche" onClick={() => jouer({ q: n })}>{n}</button>)}
            <button type="button" className="touche touche--large" onClick={() => jouer({ q: 0 })}>Raté</button>
          </div>
        </>
      )}
    </>
  )
}

export function SaisieBowling({ etat, camps, jouer }) {
  const reste = debout(etat.camps[etat.tour].boules)
  const scores = bowling.scores(etat)
  return (
    <>
      <Compteurs camps={camps} valeurs={scores} tour={etat.fini ? null : etat.tour} />
      {!etat.fini && (
        <>
          <p>{reste === 10 ? `${camps[etat.tour].nom} : combien de quilles tombées ?` : `Il en reste ${reste}. Combien sont tombées ?`}</p>
          <div className="touches touches--4">
            {suite(reste).map((n) => <button key={n} type="button" className={`touche${n === reste ? ' touche--ok' : ''}`} onClick={() => jouer({ q: n })}>{n === reste ? (reste === 10 ? 'Strike' : 'Spare') : n}</button>)}
          </div>
        </>
      )}
      {camps.map((c, k) => (
        <div key={c.nom} className="defile" style={styleJoueur(c.joueur)}>
          <table className="tableau">
            <caption>{c.nom}</caption>
            <thead><tr>{suite(10, 1).map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
            <tbody>
              <tr>{suite(9).map((n) => { const x = carreaux(etat.camps[k].boules)[n]; return <td key={n}>{x ? signes(x) : ''}<small>{x?.cumul ?? ' '}</small></td> })}</tr>
            </tbody>
          </table>
        </div>
      ))}
    </>
  )
}
