import { styleJoueur } from '../../ui/couleurs.js'

/** Le score de chaque camp ; celui qui joue prend sa couleur. valeurs, dessous : un par camp. */
export function Compteurs({ camps, valeurs, dessous = [], tour = null }) {
  return (
    <div className={`compteurs${camps.length > 2 ? ' compteurs--serres' : ''}`}>
      {camps.map((c, i) => (
        <div key={c.nom} className={`compteur${i === tour ? ' compteur--actif' : ''}`} style={styleJoueur(c.joueur)} aria-current={i === tour || undefined}>
          <b>{c.nom}</b><span className="gros">{valeurs[i]}</span>{dessous[i] && <span className="petit">{dessous[i]}</span>}
        </div>
      ))}
    </div>
  )
}
