import { finirAvec } from '../moteurs/flechettes.js'
import { Compteurs } from './Compteurs.jsx'
import { Fleches } from './Fleches.jsx'

const NUMEROS = Array.from({ length: 20 }, (_, i) => i + 1)
const moyenne = (c) => (c.fleches ? ((c.total / c.fleches) * 3).toFixed(1).replace('.', ',') : '0')

/** 501 et 301 : chaque fléchette est retirée tout de suite, et l'app propose une fin avec celles qui restent. */
export function SaisieX01({ partie, etat, camps, jouer }) {
  const { sortie, manches } = partie.options
  const actif = etat.camps[etat.tour]
  const { joueurs } = camps[etat.tour]
  const fin = !etat.fini && finirAvec(actif.reste, sortie === 'double', 3 - etat.volee.length)
  const avant = etat.camps.at(etat.tour - 1)

  return (
    <>
      <Compteurs camps={camps} valeurs={etat.camps.map((c) => c.reste)} tour={etat.fini ? null : etat.tour}
        dessous={etat.camps.map((c) => `Moyenne ${moyenne(c)}${manches > 1 ? `, ${c.manches} manche${c.manches > 1 ? 's' : ''}` : ''}`)} />
      {!etat.fini && (
        <>
          <p>
            {joueurs.length > 1 && <b>{joueurs[actif.volees % joueurs.length].nom} lance. </b>}
            {fin ? <>Pour finir : <b>{fin.join(', ')}</b></> : avant.derniere ? <span className="discret">{camps.at(etat.tour - 1).nom} : {avant.derniere}</span> : 'Touche chaque fléchette dès qu’elle est plantée.'}
          </p>
          <Fleches key={partie.coups.length} numeros={NUMEROS} volee={etat.volee} onLancer={(d) => jouer({ d })} />
        </>
      )}
    </>
  )
}
