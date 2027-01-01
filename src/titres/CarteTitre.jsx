import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { dateCourte } from '../noyau/temps.js'
import { Photo } from '../records/Photo.jsx'
import { fondCamp } from '../ui/couleurs.js'
import { depuisQuand, nomTitre } from './titres.js'

/** Un titre : qui, à quoi, depuis quand, avec la photo du jour où il a été gagné. onOuvrir facultatif. */
export function CarteTitre({ titre, app, onOuvrir }) {
  const { groupe, moi } = app
  const Balise = onOuvrir ? 'button' : 'div'
  return (
    <Balise className="titre" style={{ background: fondCamp(titre.joueurs.map((id) => joueurDe(groupe, id))) }} {...(onOuvrir ? { type: 'button', onClick: onOuvrir } : {})}>
      {titre.photo_chemin && <Photo chemin={titre.photo_chemin} texte={`${nomTitre(titre)}, la photo`} />}
      <span className="titre__texte">
        <b>{groupe.disciplines.find((d) => d.id === titre.discipline_id)?.nom}</b>
        <span className="gros">{nomTitre(titre)}</span>
        <span><b>{enumerer(titre.joueurs.map(nommer(groupe, moi.id, 'Toi')))}</b>, {depuisQuand(titre, dateCourte(titre.depuis))}</span>
      </span>
    </Balise>
  )
}
