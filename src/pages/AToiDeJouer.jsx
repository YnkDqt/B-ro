import { CarteDefi } from '../defis/CarteDefi.jsx'
import { CarteDefiBande } from '../defis/CarteDefiBande.jsx'
import { nommer } from '../groupes/joueurs.js'
import { accepterObjectif, retirerObjectif } from '../noyau/base-objectifs.js'
import { confirmerPerformance, garderPourMoi } from '../noyau/base-records.js'
import { confirmerResultat } from '../noyau/base-resultats.js'
import { ilYA } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { phraseObjectif } from '../objectifs/regles.js'
import { CarteGages } from '../paris/CarteGages.jsx'
import { CartePari } from '../paris/CartePari.jsx'
import { defisAMontrer, gagesDus } from '../paris/regles.js'
import { afficherValeur, detailTrail } from '../records/valeurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { phrasePour } from '../resultats/phrases.js'
import { Btn, Erreur } from '../ui/atomes.jsx'

/** Tout ce qui attend une réponse de la personne connectée. Rien ne s'affiche s'il n'y a rien. */
export function AToiDeJouer({ app, attente, onOuvrir }) {
  const { groupe, moi, donnees, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  const gages = gagesDus(donnees.gages)
  const { resultats, performances, aRevoir, defis, paris, objectifs } = attente
  if (resultats.length + performances.length + aRevoir.length + defis.length + paris.length + objectifs.length + gages.length === 0) return null

  const nom = nommer(groupe, moi.id)
  const compte = (uid) => nom(groupe.joueurs.find((j) => j.user_id === uid)?.id)
  const discipline = (id) => groupe.disciplines.find((d) => d.id === id)
  const question = (cle, texte, oui, non, motNon = 'Non, à revoir') => (
    <section key={cle} className="carte">
      <p>{texte}</p>
      <div className="rangee">
        <Btn className="plein" disabled={occupe} onClick={oui}>Oui, c’est vrai</Btn>
        <Btn className="plein" disabled={occupe} onClick={non}>{motNon}</Btn>
      </div>
    </section>
  )

  return (
    <section className="accueil__section">
      <h2>On t’attend</h2>
      <Erreur>{erreur}</Erreur>
      {resultats.map((r) => question(r.id,
        <><b>{compte(r.saisi_par)}</b> a noté : {phrasePour(r, moi.id, nom, enTemps(discipline(r.discipline_id)))} ({discipline(r.discipline_id)?.nom}, {ilYA(r.joue_le)}). C’est vrai ?</>,
        () => agir(confirmerResultat(r.id)), () => onOuvrir({ genre: 'match', id: r.id })))}
      {performances.map((p) => question(p.id,
        <><b>{compte(p.saisi_par)}</b> a noté : {nom(p.joueur_id)}, {discipline(p.discipline_id)?.nom}, {afficherValeur(p.valeur, discipline(p.discipline_id))}{detailTrail(p) && ` (${detailTrail(p)})`}. C’est vrai ?</>,
        () => agir(confirmerPerformance(p.id)), () => onOuvrir({ genre: 'marque', id: p.id }), p.preuve_chemin ? 'Voir la photo' : undefined))}
      {aRevoir.map((x) => (
        <section key={x.id} className="carte">
          <p><b>{x.genre === 'marque' ? 'Refusé' : 'À revoir'}{x.conteste_par && ` ${x.genre === 'marque' ? 'par' : 'selon'} ${compte(x.conteste_par)}`} :</b> {discipline(x.discipline_id)?.nom}, noté {ilYA(x.saisi_le)}.{x.motif && ` «\u00a0${x.motif}\u00a0»`}{x.joueur_id === moi.id && ' Ça reste dans tes records perso.'}</p>
          <div className="rangee">
            {x.joueur_id === moi.id && <Btn className="plein" disabled={occupe} onClick={() => agir(garderPourMoi(x.id))}>Garder pour moi</Btn>}
            <Btn className="plein" onClick={() => onOuvrir({ genre: x.genre, id: x.id })}>{x.genre === 'marque' ? 'Voir la marque' : 'Corriger ou effacer'}</Btn>
          </div>
        </section>
      ))}
      {objectifs.map((o) => (
        <section key={o.id} className="carte">
          <p><b>{compte(o.propose_par)}</b> propose un objectif : {phraseObjectif(o, discipline(o.discipline_id) ?? {})}, <b>+{o.points} points</b>. On le garde ?</p>
          <div className="rangee">
            <Btn className="plein" disabled={occupe} onClick={() => agir(accepterObjectif(o.id))}>D’accord</Btn>
            <Btn className="plein" disabled={occupe} onClick={() => agir(retirerObjectif(o.id))}>Non merci</Btn>
          </div>
        </section>
      ))}
      {defisAMontrer(defis, moi.id).map(({ defi, lot }) => (lot ? <CarteDefiBande key={defi.id} lot={lot} app={app} /> : <CarteDefi key={defi.id} defi={defi} app={app} />))}
      {paris.map((p) => <CartePari key={p.id} pari={p} app={app} />)}
      {gages.length > 0 && <CarteGages gages={gages} app={app} />}
    </section>
  )
}
