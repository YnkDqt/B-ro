import { useState } from 'react'
import { Btn, Modal } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'

const Paliers = ({ niveau, sur }) => (
  <span className="badge__paliers" role="img" aria-label={`Palier ${niveau} sur ${sur}`}>{Array.from({ length: sur }, (_, i) => <span key={i} className={i < niveau ? 'badge__palier badge__palier--fait' : 'badge__palier'} />)}</span>
)

/** Le mur des badges, à la couleur de la personne. badges : murBadges() ; seulement les gagnés pour un pote (sien). Toucher un badge dit comment il se gagne. */
export function MurBadges({ badges, joueur, sien = false }) {
  const [ouvert, setOuvert] = useState(null)
  const gagnes = badges.filter((b) => b.niveau > 0)
  const liste = sien ? gagnes : badges
  if (!liste.length) return <p className="discret">Aucun badge pour l’instant.</p>
  return (
    <>
      <p className="discret">{gagnes.length} sur {badges.length}. Chaque barre est un palier{sien ? '.' : ', touche un badge pour voir le suivant.'}</p>
      <div className="badges" style={styleJoueur(joueur)}>
        {liste.map((b) => (
          <button key={b.id} type="button" className={`badge${b.niveau ? ' badge--gagne' : ''}`} onClick={() => setOuvert(b)}>
            <b>{b.nom}</b>
            <Paliers niveau={b.niveau} sur={b.sur} />
          </button>
        ))}
      </div>
      {ouvert && (
        <Modal ouvert titre={ouvert.nom} onFermer={() => setOuvert(null)}>
          <p className="fort">{ouvert.texte}.</p>
          <p className="discret">{ouvert.suite ? `${ouvert.niveau ? 'Prochain palier' : 'Pour le gagner'} : ${ouvert.suite}.` : 'Dernier palier atteint. Respect.'}</p>
          <Btn onClick={() => setOuvert(null)}>Fermer</Btn>
        </Modal>
      )}
    </>
  )
}
