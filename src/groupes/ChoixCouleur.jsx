import { changerCouleur } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Erreur } from '../ui/atomes.jsx'
import { COULEURS, styleJoueur } from '../ui/couleurs.js'

/** Les huit couleurs ; la choisie porte la marque donnée (« Toi », un prénom). */
export function ChoixCouleur({ joueur, marque, onChange }) {
  const { agir, erreur, occupe } = useAction(onChange)
  return (
    <>
      <div className="rangee" role="group" aria-label="Couleur">
        {COULEURS.map((c) => (
          <button key={c.id} type="button" className="couleur" style={styleJoueur({ couleur: c.id })} aria-label={c.nom} aria-pressed={joueur.couleur === c.id}
            disabled={occupe} onClick={() => agir(changerCouleur(joueur.id, c.id))}>{joueur.couleur === c.id ? marque : ''}</button>
        ))}
      </div>
      <Erreur>{erreur}</Erreur>
    </>
  )
}
