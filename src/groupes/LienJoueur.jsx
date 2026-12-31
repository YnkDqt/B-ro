import { Jeton } from '../ui/joueur.jsx'
import { pageJoueur } from './joueurs.js'

/** La lettre d'une personne : on la touche pour ouvrir son espace. onVoir : à la place, si elle est dans un autre groupe. */
export function LienJoueur({ joueur, app, onVoir }) {
  if (!joueur) return <Jeton />
  return (
    <button type="button" className="lien-joueur" aria-label={joueur.id === app.moi.id ? 'Ton espace' : `Voir ${joueur.nom}`} title={joueur.nom}
      onClick={onVoir ?? (() => app.allerA(...pageJoueur(joueur.id, app.moi.id)))}><Jeton joueur={joueur} /></button>
  )
}
