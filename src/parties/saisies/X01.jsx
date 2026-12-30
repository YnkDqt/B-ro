import { useState } from 'react'
import { Btn, Erreur } from '../../ui/atomes.jsx'
import { finirAvec, voleePossible } from '../moteurs/flechettes.js'
import { Compteurs } from './Compteurs.jsx'

const RAPIDES = [26, 41, 45, 60, 85, 100, 140, 180]
const moyenne = (c) => (c.volees ? (c.total / c.volees).toFixed(1).replace('.', ',') : '0')

/** 501 et 301 : on tape le total de la volée, l'app retire et propose une fin. */
export function SaisieX01({ partie, etat, camps, jouer }) {
  const [texte, setTexte] = useState('')
  const [erreur, setErreur] = useState(null)
  const { sortie, manches } = partie.options
  const actif = etat.camps[etat.tour]
  const lanceur = camps[etat.tour].joueurs[actif.volees % camps[etat.tour].joueurs.length]
  const fin = finirAvec(actif.reste, sortie === 'double')
  const p = Number(texte)
  const finit = texte !== '' && p === actif.reste

  function valider(points) {
    if (!voleePossible(points)) return setErreur(points > 180 ? 'Une volée fait 180 au plus.' : 'Ce total est impossible avec 3 fléchettes.')
    if (points === actif.reste && !fin) return setErreur(sortie === 'double' ? `${points} ne se finit pas sur un double.` : 'Impossible en 3 fléchettes.')
    setTexte('')
    setErreur(null)
    jouer({ p: points })
  }
  const taper = (n) => { setErreur(null); setTexte((t) => `${t}${n}`.replace(/^0+(?=\d)/, '').slice(0, 3)) }

  return (
    <>
      <Compteurs camps={camps} valeurs={etat.camps.map((c) => c.reste)} tour={etat.fini ? null : etat.tour}
        dessous={etat.camps.map((c) => `Moyenne ${moyenne(c)}${manches > 1 ? `, ${c.manches} manche${c.manches > 1 ? 's' : ''}` : ''}`)} />
      {!etat.fini && (
        <>
          <div className="volee">
            <span>{camps[etat.tour].joueurs.length > 1 && <b>{lanceur.nom} lance. </b>}{fin ? <>Pour finir : <b>{fin.join(', ')}</b></> : 'Total des 3 fléchettes'}</span>
            <span className="gros" aria-live="polite">{texte || '–'}</span>
          </div>
          <Erreur>{erreur}</Erreur>
          <div className="touches touches--4">{RAPIDES.map((n) => <button key={n} type="button" className="touche touche--rapide" onClick={() => valider(n)}>{n}</button>)}</div>
          <div className="touches touches--3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} type="button" className="touche" onClick={() => taper(n)}>{n}</button>)}
            <button type="button" className="touche" onClick={() => { setErreur(null); setTexte((t) => t.slice(0, -1)) }} aria-label="Effacer un chiffre">←</button>
            <button type="button" className="touche" onClick={() => taper(0)}>0</button>
            <button type="button" className="touche touche--ok" onClick={() => valider(p)}>{texte ? 'OK' : 'Raté'}</button>
          </div>
          {finit && fin && sortie === 'double' && <p className="discret petit">OK seulement si la dernière est dans un double. Sinon, valide un raté : efface, puis « Raté ».</p>}
          {actif.reste <= 180 && !finit && <Btn variante="lien" onClick={() => valider(0)}>J’ai dépassé, volée annulée</Btn>}
        </>
      )}
    </>
  )
}
