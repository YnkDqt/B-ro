import { useState } from 'react'
import { joueurDe } from '../groupes/joueurs.js'
import { BandeMarque } from './BandeMarque.jsx'
import { DetailPerf } from '../records/DetailPerf.jsx'
import { BandeMatch } from '../resultats/BandeMatch.jsx'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { parJour } from './evenements.js'

/** Une nouvelle sans score : un défi, un pari, une arrivée… */
function Nouvelle({ evenement, app }) {
  const { joueurId, texte, vers } = evenement
  const Balise = vers ? 'button' : 'div'
  return (
    <Balise className="nouvelle" {...(vers ? { type: 'button', onClick: () => app.allerA(...vers) } : {})}>
      {joueurId && <Jeton joueur={joueurDe(app.groupe, joueurId)} />}
      <span><b className="fort">{evenement.titre}</b><span className="discret">{texte}</span></span>
    </Balise>
  )
}

/** Le journal, jour par jour. liste : événements déjà triés. */
export function Fil({ liste, app }) {
  const { groupe, moi, donnees } = app
  const [ouvert, setOuvert] = useState(null)
  const fermer = () => setOuvert(null)
  const chercher = (genre, source) => (ouvert?.genre === genre ? source.find((x) => x.id === ouvert.id) : null)
  const match = chercher('match', donnees.resultats)
  const marque = chercher('marque', donnees.performances)

  return (
    <div className="fil">
      {parJour(liste).map(({ jour, liste: duJour }) => (
        <section key={jour} className="fil__jour">
          <h3>{jour}</h3>
          {duJour.map((e) => (e.element ? (
            <article key={e.id} className="fil__entree">
              <b className="fort">{e.titre}</b>
              {e.genre === 'match'
                ? <BandeMatch resultat={e.element} groupe={groupe} moiId={moi.id} onOuvrir={() => setOuvert(e)} />
                : <BandeMarque perf={e.element} app={app} onOuvrir={() => setOuvert(e)} />}
            </article>
          ) : <Nouvelle key={e.id} evenement={e} app={app} />))}
        </section>
      ))}
      {match && <DetailResultat resultat={match} app={app} onFermer={fermer} />}
      {marque && <DetailPerf perf={marque} app={app} onFermer={fermer} />}
    </div>
  )
}
