import { enumerer, nommer } from '../groupes/joueurs.js'
import { etatSaison, quand } from './calcul.js'

/** La saison de pronos en cours : à remplir, ou à suivre. */
export function CartePronos({ saison: s, app }) {
  const { groupe, moi, allerA } = app
  const ouverte = etatSaison(s) === 'ouverte'
  return (
    <button type="button" className="partie-carte" onClick={() => allerA('saisonPronos', { id: s.id })}>
      <span className="bande__haut"><span>Pronos foot {s.nom}</span><span>{ouverte ? `Jusqu’au ${quand(s.limite)}` : 'Tout est révélé'}</span></span>
      <span>{enumerer(s.joueurs.map(nommer(groupe, moi.id, 'Toi')))}</span>
      <b>{ouverte && s.joueurs.includes(moi.id) ? 'Remplir mes pronos' : ouverte ? 'Voir où ils en sont' : 'Voir les points'}</b>
    </button>
  )
}
