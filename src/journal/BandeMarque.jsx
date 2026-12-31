import { joueurDe, nommer } from '../groupes/joueurs.js'
import { ilYA } from '../noyau/temps.js'
import { Valeur } from '../records/Valeur.jsx'
import { detailTrail } from '../records/valeurs.js'
import { styleJoueur } from '../ui/couleurs.js'

/** Une marque dans le fil : pleine couleur si elle a pris le record, neutre sinon. */
export function BandeMarque({ perf, app, onOuvrir }) {
  const { groupe, moi, donnees } = app
  const record = groupe.disciplines.find((d) => d.id === perf.discipline_id)
  const pris = donnees.historique.some((h) => h.id === perf.id)
  const mot = { en_attente: ', à confirmer', conteste: ', à revoir' }[perf.statut] ?? (pris ? ', record battu' : '')
  return (
    <button type="button" className="bande" onClick={onOuvrir}>
      <span className="bande__haut"><span>{record?.nom}{detailTrail(perf) && `, ${detailTrail(perf)}`}{mot}</span><span>{ilYA(perf.saisi_le)}</span></span>
      <span className={`bande__record${pris ? '' : ' bande__record--simple'}`} style={styleJoueur(joueurDe(groupe, perf.joueur_id))}>
        <b>{nommer(groupe, moi.id, 'Toi')(perf.joueur_id)}</b><Valeur valeur={perf.valeur} record={record} />
      </span>
    </button>
  )
}
