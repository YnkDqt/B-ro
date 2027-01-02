import { joueurDe } from '../groupes/joueurs.js'
import { ouvrirPartie } from '../noyau/base-parties.js'
import { useAction } from '../noyau/useAction.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { ApresMatch } from '../resultats/ApresMatch.jsx'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'

/** Plein écran après chaque chose racontée. params : { joueurId, sur, gros, unite, titre, texte, bonus, tenu, notes, mot, vers, versParams, revanche, resultatId, parcours, carte }. resultatId : un match, et parcours si c'est une course comptée ; carte : l'image d'une marque ou d'une saison. */
export function PageBravo({ app, params: p }) {
  const { agir, erreur, occupe } = useAction((id) => { app.recharger(); app.allerA('partie', { id }) })
  const resultat = p.resultatId && app.donnees.resultats.find((r) => r.id === p.resultatId)
  const rejouer = () => (p.revanche.partie ? agir(ouvrirPartie(app.groupe.id, p.revanche.partie)) : app.allerA(p.revanche.page, p.revanche.params))
  return (
    <div className="bravo" style={styleJoueur(joueurDe(app.groupe, p.joueurId))}>
      <b>{p.sur}</b>
      <div className="pile">
        <span className={`gros${String(p.gros ?? '').length > 6 ? ' gros--long' : ''}`}>{p.gros}{p.unite && <small className="unite">{p.unite}</small>}</span>
        <h1>{p.titre}</h1>
        {p.bonus > 0 && <p><b>Objectif atteint : +{p.bonus} points au classement.</b></p>}
        {p.tenu && <p><b>Objectif de l’année tenu : {p.tenu}.</b></p>}
        {p.notes?.map((n) => <b key={n}>{n}</b>)}
        <p>{p.texte}</p>
        {resultat && <ApresMatch resultat={resultat} app={app} variante="encre" parcours={p.parcours} />}
        {p.carte && <BoutonPartager carte={p.carte} variante="encre" />}
      </div>
      <div className="pile">
        <Erreur>{erreur}</Erreur>
        {p.revanche && <Btn variante="encre" disabled={occupe} onClick={rejouer}>Revanche</Btn>}
        <Btn variante={p.revanche ? 'lien' : 'encre'} onClick={() => app.allerA(p.vers ?? 'accueil', p.versParams)}>{p.mot ?? 'Retour à l’accueil'}</Btn>
        <Btn variante="lien" onClick={() => app.allerA('ajouter')}>Ajouter autre chose</Btn>
      </div>
    </div>
  )
}
