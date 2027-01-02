import { useState } from 'react'
import { Btn } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { DetailBadge } from './DetailBadge.jsx'
import { Paliers } from './Paliers.jsx'

/** Le mur des badges, à la couleur de la personne : les gagnés d'abord, les autres sur demande (jamais pour un pote, sien). badges : murBadges(). Toucher un badge dit pourquoi il est là, ou comment le gagner. */
export function MurBadges({ app, badges, joueur, sien = false }) {
  const [ouvert, setOuvert] = useState(null)
  const [reste, setReste] = useState(false)
  const gagnes = badges.filter((b) => b.niveau > 0)
  const autres = sien ? [] : badges.filter((b) => b.niveau === 0)
  const grille = (liste) => (
    <div className="badges" style={styleJoueur(joueur)}>
      {liste.map((b) => (
        <button key={b.id} type="button" className={`badge${b.niveau ? ' badge--gagne' : ''}`} onClick={() => setOuvert(b)}>
          <b>{b.nom}</b>
          <span className="badge__rang"><Paliers niveau={b.niveau} sur={b.sur} rang={b.rang} />{b.rang && <small aria-hidden="true">{b.rang}</small>}</span>
        </button>
      ))}
    </div>
  )
  return (
    <>
      <p className="discret">{gagnes.length ? `${gagnes.length} sur ${badges.length}. Touche un badge pour voir d’où il vient.` : 'Aucun badge pour l’instant.'}</p>
      {gagnes.length > 0 && grille(gagnes)}
      {autres.length > 0 && <Btn aria-expanded={reste} onClick={() => setReste(!reste)}>{reste ? 'Cacher ceux qui manquent' : autres.length > 1 ? `Encore ${autres.length} badges à décrocher` : 'Encore 1 badge à décrocher'}</Btn>}
      {reste && grille(autres)}
      {ouvert && <DetailBadge badge={ouvert} app={app} onFermer={() => setOuvert(null)} />}
    </>
  )
}
