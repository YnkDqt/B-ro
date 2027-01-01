import { joueurDe } from '../groupes/joueurs.js'
import { ilYA } from '../noyau/temps.js'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { nomsCamps, pointsAffiches } from './partie.js'
import { NotesPartie } from './NotesPartie.jsx'

/** Une partie en pause : où on en était, la photo du plateau, les mots laissés. params.id : la partie. */
export function PagePause({ app, params }) {
  const { groupe, moi, donnees, allerA } = app
  const partie = donnees.parties.find((p) => p.id === params.id)
  if (!partie) return <div className="page">{donnees.pret ? <Empty titre="Cette partie est finie." action={<Btn onClick={() => allerA('accueil')}>Accueil</Btn>} /> : <p className="discret">Chargement…</p>}</div>
  const points = pointsAffiches(partie.etat)
  return (
    <div className="page">
      <PageTitle action={<Btn onClick={() => allerA('accueil')}>Accueil</Btn>}>{partie.etat.nom}</PageTitle>
      <p className="discret">En pause, dernier point {ilYA(partie.maj_le)}. Elle vous attend 7 jours, ou 90 avec un mot ou une photo.</p>
      <Btn variante="primaire" onClick={() => allerA('partie', { id: partie.id })}>Reprendre la partie</Btn>
      <section>
        <h2>Où on en était</h2>
        {nomsCamps(partie.etat, groupe, moi.id).map((nom, i) => (
          <div key={partie.etat.camps[i].join()} className="ligne">
            <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, partie.etat.camps[i][0]))} />
            <b className="ligne__libelle">{nom}</b>
            {points && <span className="gros">{points[i]}</span>}
          </div>
        ))}
      </section>
      <h2>Pour reprendre pareil</h2>
      <NotesPartie partieId={partie.id} app={app} ouverte={!groupe.archive_le} />
    </div>
  )
}
