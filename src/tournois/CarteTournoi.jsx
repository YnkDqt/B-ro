import { enumerer, nommer } from '../groupes/joueurs.js'
import { etatTournoi, prochain } from './tableau.js'

/** Un tournoi en cours, sur l'accueil et dans les jeux : le prochain match, le mien d'abord. */
export function CarteTournoi({ tournoi, app }) {
  const { groupe, moi, allerA } = app
  const etat = etatTournoi(tournoi)
  const m = prochain(etat, tournoi.camps, moi.id)
  const camp = (i) => enumerer(tournoi.camps[i].map(nommer(groupe, moi.id, 'Toi')))
  return (
    <button type="button" className="partie-carte" onClick={() => allerA('tableau', { id: tournoi.id })}>
      <span className="bande__haut"><span>Tournoi, {groupe.disciplines.find((d) => d.id === tournoi.discipline_id)?.nom}</span><span>{etat.joues} sur {etat.total}</span></span>
      {m && <span className="partie-carte__suite">{camp(m.a)} contre {camp(m.b).replace('Toi', 'toi')}</span>}
      <b>Voir le tournoi</b>
    </button>
  )
}
