import { useState } from 'react'
import { joueurDe, pageJoueur } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { BandeMarque } from './BandeMarque.jsx'
import { DetailPerf } from '../records/DetailPerf.jsx'
import { BandeMatch } from '../resultats/BandeMatch.jsx'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { parJour } from './evenements.js'

/** Une nouvelle sans score : un défi, un pari, une arrivée… La lettre ouvre la personne, le texte ce qui s'est passé. */
function Nouvelle({ evenement: e, app, onOuvrir }) {
  const { groupe, moi } = e.app ?? app
  const ouvrable = e.vers || e.voir
  const Balise = ouvrable ? 'button' : 'div'
  return (
    <div className="nouvelle">
      {e.joueurId && <LienJoueur joueur={joueurDe(groupe, e.joueurId)} app={app} onVoir={() => onOuvrir({ ...e, vers: pageJoueur(e.joueurId, moi.id) })} />}
      <Balise className="nouvelle__texte" {...(ouvrable ? { type: 'button', onClick: () => onOuvrir(e) } : {})}>
        <b className="fort">{e.titre}</b><span className="discret">{e.texte}</span>{e.groupe && <span className="discret petit">{e.groupe}</span>}
      </Balise>
    </div>
  )
}

/** Le journal, jour par jour. liste : événements déjà triés ; ouvrir : { genre, id } à montrer d'emblée. Un événement d'un autre groupe (reunir) y emmène. */
export function Fil({ liste, app, ouvrir = null }) {
  const { donnees } = app
  const [ouvert, setOuvert] = useState(ouvrir)
  async function ouvrirEvenement(e) {
    if (e.app && (await app.changerGroupe(e.app.groupe.id)).erreur) return
    if (e.vers) return app.allerA(...e.vers)
    if (e.app) return app.allerA('journal', { ouvrir: e.voir ?? { genre: e.genre, id: e.id } })
    setOuvert(e.voir ?? e)
  }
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
            <article key={e.cle ?? e.id} className="fil__entree">
              <b className="fort">{e.titre}</b>{e.groupe && <span className="discret petit">{e.groupe}</span>}
              {e.genre === 'match'
                ? <BandeMatch resultat={e.element} groupe={(e.app ?? app).groupe} moiId={(e.app ?? app).moi.id} onOuvrir={() => ouvrirEvenement(e)} />
                : <BandeMarque perf={e.element} app={e.app ?? app} onOuvrir={() => ouvrirEvenement(e)} />}
            </article>
          ) : <Nouvelle key={e.cle ?? e.id} evenement={e} app={app} onOuvrir={ouvrirEvenement} />))}
        </section>
      ))}
      {match && <DetailResultat resultat={match} app={app} onFermer={fermer} />}
      {marque && <DetailPerf perf={marque} app={app} onFermer={fermer} />}
    </div>
  )
}
