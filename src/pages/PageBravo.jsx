import { joueurDe } from '../groupes/joueurs.js'
import { Btn } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'

/** Plein écran après chaque chose racontée. params : { joueurId, sur, gros, titre, texte, bonus, tenu, mot, vers, versParams }. */
export function PageBravo({ app, params: p }) {
  return (
    <div className="bravo" style={styleJoueur(joueurDe(app.groupe, p.joueurId))}>
      <b>{p.sur}</b>
      <div className="pile">
        <span className={`gros${String(p.gros ?? '').length > 6 ? ' gros--long' : ''}`}>{p.gros}</span>
        <h1>{p.titre}</h1>
        {p.bonus > 0 && <p><b>Objectif atteint : +{p.bonus} points dans la saison.</b></p>}
        {p.tenu && <p><b>Objectif de l’année tenu : {p.tenu}.</b></p>}
        <p>{p.texte}</p>
      </div>
      <div className="pile">
        <Btn variante="encre" onClick={() => app.allerA(p.vers ?? 'accueil', p.versParams)}>{p.mot ?? 'Retour à l’accueil'}</Btn>
        <Btn variante="lien" onClick={() => app.allerA('jouer')}>Jouer</Btn>
      </div>
    </div>
  )
}
