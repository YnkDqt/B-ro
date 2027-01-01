import { enumerer, nommer } from '../groupes/joueurs.js'
import { jourLocal } from '../noyau/temps.js'
import { campsEpreuve, etatOlympiade, periode, premiers } from './calcul.js'

/** Une olympiade qui arrive ou en cours, sur l'accueil et dans les jeux : qui est en tête, et la prochaine épreuve. */
export function CarteOlympiade({ olympiade: o, app }) {
  const { groupe, moi, allerA } = app
  const etat = etatOlympiade(o)
  const tete = premiers(etat.equipes.length ? etat.equipes : etat.individuel).map((l) => l.nom ?? nommer(groupe, moi.id, 'Toi')(l.joueur))
  const suivante = o.epreuves.find((e) => !campsEpreuve(e))
  return (
    <button type="button" className="partie-carte" onClick={() => allerA('programme', { id: o.id })}>
      <span className="bande__haut"><span>Olympiades, {periode(o).toLowerCase()}</span><span>{etat.total > 0 && `${etat.notees} sur ${etat.total}`}</span></span>
      <span className="partie-carte__suite">{o.nom}</span>
      {tete.length > 0 && <span>En tête : {enumerer(tete)}</span>}
      {suivante && <span>{o.debut > jourLocal() ? 'On commence par' : 'Ensuite'} : {suivante.nom}</span>}
      <b>Voir le programme</b>
    </button>
  )
}
