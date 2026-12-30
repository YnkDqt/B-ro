import { styleJoueur } from '../../ui/couleurs.js'
import { annoncer } from '../moteurs/echanges.js'
import { pointsAffiches } from '../partie.js'

/** Deux camps face à face : on touche celui qui marque. Pétanque : on touche le nombre de points de la mène. */
export function SaisieEchanges({ partie, etat, camps, jouer }) {
  const { pas = 1, service, manches } = partie.options
  const tennis = partie.moteur === 'tennis'
  const gros = tennis && !etat.fini ? annoncer(etat) : pointsAffiches(partie, etat)
  const sert = (i) => (tennis || service) && !etat.fini && etat.service === i
  const compte = (i) => [
    tennis && !etat.fini && `${etat.jeux[i]} jeu${etat.jeux[i] > 1 ? 'x' : ''}`,
    manches > 1 && !etat.fini && `${etat.manches[i]} ${tennis ? 'set' : 'manche'}${etat.manches[i] > 1 ? 's' : ''}`,
  ].filter(Boolean).join(', ')
  return (
    <>
      <div className="face">
        {camps.map((c, i) => {
          const Balise = pas > 1 || etat.fini ? 'div' : 'button'
          return (
            <Balise key={c.nom} className="face__camp" style={styleJoueur(c.joueur)}
              {...(Balise === 'button' ? { type: 'button', onClick: () => jouer({ c: i }), 'aria-label': `Point pour ${c.nom}, ${gros[i]}` } : {})}>
              <b>{c.nom}</b>
              <span className="gros">{gros[i]}</span>
              <span>{compte(i)}</span>
              {(tennis || service) && <span className={`face__sert${sert(i) ? '' : ' face__sert--non'}`}>au service</span>}
            </Balise>
          )
        })}
      </div>
      {!etat.fini && pas === 1 && <p className="discret">Touche le côté qui marque.</p>}
      {!etat.fini && pas > 1 && camps.map((c, i) => (
        <div key={c.nom} className="pile">
          <b>{c.nom}, points de la mène</b>
          <div className="touches touches--6" style={styleJoueur(c.joueur)}>
            {Array.from({ length: pas }, (_, n) => <button key={n} type="button" className="touche touche--couleur" aria-label={`${n + 1} pour ${c.nom}`} onClick={() => jouer({ c: i, n: n + 1 })}>{n + 1}</button>)}
          </div>
        </div>
      ))}
      {etat.sets.length > 0 && manches > 1 && <p>{etat.sets.map((s) => `${s[0]}-${s[1]}`).join(', ')}</p>}
    </>
  )
}
