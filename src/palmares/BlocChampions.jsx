import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { fondCamp } from '../ui/couleurs.js'

/** En haut des records : une carte par championnat, à la couleur du plus titré (une bande chacun à égalité). Elle ouvre la frise. */
export function BlocChampions({ liste, app }) {
  const { groupe, moi, allerA } = app
  const noms = (ids) => enumerer(ids.map(nommer(groupe, moi.id, 'Toi')))
  if (!liste.length) return null
  return (
    <section className="pile">
      <h2>Les champions</h2>
      <div className="mur">
        {liste.map(({ id, nom, regne: { rois, titres, tenant }, vers }) => (
          <button key={id} type="button" className="mur__record" style={{ background: fondCamp(rois.map((j) => joueurDe(groupe, j))) }} onClick={() => allerA(...vers)}>
            <span><b>{nom}</b><span>{noms(rois)}{rois.length > 1 && ', à égalité'}</span><span>{noms(rois) === noms(tenant.gagnants) ? `Dernier titre en ${tenant.nom}` : `${tenant.nom} : ${noms(tenant.gagnants)}`}</span></span>
            <span className="gros">{titres}<small className="unite">{'\u00a0'}titre{titres > 1 ? 's' : ''}</small></span>
          </button>
        ))}
      </div>
    </section>
  )
}
