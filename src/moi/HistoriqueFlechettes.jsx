import { dateCourte } from '../noyau/temps.js'
import { Courbe } from '../ui/Courbe.jsx'

const DERNIERS = 5
const virgule = (n) => n.toFixed(1).replace('.', ',')

function Ligne({ nom, children }) {
  return <div className="ligne"><span className="ligne__libelle discret">{nom}</span><b>{children}</b></div>
}

/** Moyennes et exploits au 501 et au 301. histo : historiqueFlechettes() ; joueur : la personne, pour la couleur. */
export function HistoriqueFlechettes({ histo, joueur }) {
  const { nb, moyenne, meilleur, cents, max, sortie, matchs } = histo
  return (
    <>
      <div className="chiffres">
        <div className="chiffre"><span className="gros">{virgule(moyenne)}</span><span>de moyenne</span></div>
        <div className="chiffre"><span className="gros">{meilleur}</span><span>meilleur tour</span></div>
        <div className="chiffre"><span className="gros">{max}</span><span>fois 180</span></div>
      </div>
      <p className="discret petit">Points par tour de 3 fléchettes, sur {nb} match{nb > 1 ? 's' : ''} de 501 et 301 compté{nb > 1 ? 's' : ''} dans l’app.</p>
      {nb > 1 && <Courbe series={[{ id: 'moyenne', nom: joueur.nom, joueur, points: matchs.map((m) => ({ x: new Date(m.le).getTime(), y: m.moyenne })) }]} format={virgule} libelle="Moyenne par match" />}
      <div>
        <Ligne nom="Tours à 100 et plus">{cents}</Ligne>
        {sortie !== null && <Ligne nom="Plus haute fin">{sortie}</Ligne>}
      </div>
      <h3>{nb > 1 ? 'Derniers matchs' : 'Dernier match'}</h3>
      <div>{matchs.slice(-DERNIERS).reverse().map((m) => (
        <div key={m.id} className="ligne ligne--haute">
          <span className="ligne__libelle"><b>{m.nom}</b><small className="discret">{dateCourte(m.le)}, meilleur tour {m.meilleur}</small></span>
          <span className="gros">{virgule(m.moyenne)}</span>
        </div>
      ))}</div>
    </>
  )
}
