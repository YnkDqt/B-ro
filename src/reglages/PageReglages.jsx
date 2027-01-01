import { useState } from 'react'
import { dureeDe } from '../classements/saison.js'
import { ReglerVoix } from '../parties/ReglerVoix.jsx'
import { useVoix } from '../parties/useVoix.js'
import { Btn, PageTitle } from '../ui/atomes.jsx'
import { ModaleSaison } from './ModaleSaison.jsx'

const LIENS = [
  { page: 'bande', nom: 'La bande', texte: 'Ajouter, inviter, retirer quelqu’un' },
  { page: 'reglerJeux', nom: 'Les jeux', texte: 'Ajouter, renommer, retirer, vos règles' },
  { page: 'reglerRecords', nom: 'Records et catégories', texte: 'Créer, renommer, déplacer, retirer' },
  { page: 'objectifs', nom: 'Objectifs à points', texte: 'Des points en plus au classement' },
  { page: 'gages', nom: 'Les gages', texte: 'La liste des gages surprises' },
  { page: 'groupe', nom: 'Mes groupes', texte: 'Changer, créer, archiver, refaire une édition' },
  { page: 'profil', nom: 'Toi', texte: 'Pseudo, couleur, photo, notifications, thème' },
]

/** Tout ce qui se règle, au même endroit. */
export function PageReglages({ app }) {
  const voix = useVoix()
  const duree = dureeDe(app.groupe.saison)
  const [modale, setModale] = useState(null)
  return (
    <div className="page page--large">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Réglages</PageTitle>
      <div className="grille">{LIENS.map((l) => (
        <button key={l.page} type="button" className="reglage" onClick={() => app.allerA(l.page)}>
          <span><b className="fort">{l.nom}</b><span className="discret">{l.texte}</span></span>
        </button>
      ))}
        <button type="button" className="reglage" onClick={() => setModale('saison')}>
          <span><b className="fort">La durée du classement</b><span className="discret">{duree.nom}{duree.mois ? ', puis on recommence' : ', on ne recommence jamais'}</span></span>
        </button>
        <button type="button" className="reglage" onClick={() => setModale('voix')}>
          <span><b className="fort">La voix des fléchettes</b><span className="discret">Homme, femme ou coupée, avec ou sans public</span></span>
        </button>
      </div>
      <ReglerVoix voix={voix} ouvert={modale === 'voix'} onFermer={() => setModale(null)} />
      {modale === 'saison' && <ModaleSaison app={app} onFermer={() => setModale(null)} />}
    </div>
  )
}
