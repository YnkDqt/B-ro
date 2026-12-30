import { ilYA } from '../noyau/temps.js'
import { styleJoueur } from '../ui/couleurs.js'
import { joueurDe } from '../groupes/joueurs.js'
import { nomsCamps, pointsAffiches } from './partie.js'

/** Une partie en cours : on la reprend, ou on la suit. */
export function CartePartie({ partie, app }) {
  const { groupe, moi, allerA } = app
  const points = pointsAffiches(partie.etat)
  const noms = nomsCamps(partie.etat, groupe, moi.id)
  return (
    <button type="button" className="partie-carte" onClick={() => allerA('partie', { id: partie.id })}>
      <span className="bande__haut"><span>{partie.etat.nom}, en cours</span><span>{ilYA(partie.maj_le)}</span></span>
      <span className="partie-carte__camps">
        {noms.map((nom, i) => (
          <span key={partie.etat.camps[i].join()} style={styleJoueur(joueurDe(groupe, partie.etat.camps[i][0]))}><b>{nom}</b>{points && <span className="gros">{points[i]}</span>}</span>
        ))}
      </span>
      <b>Reprendre</b>
    </button>
  )
}
