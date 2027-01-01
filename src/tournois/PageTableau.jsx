import { useState } from 'react'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { supprimerTournoi } from '../noyau/base-tournois.js'
import { useAction } from '../noyau/useAction.js'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { Btn, ConfirmDialog, Empty, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { ModaleScore } from './ModaleScore.jsx'
import { etatTournoi, FORMULES, prochain, qualifies } from './tableau.js'

/** Suivre un tournoi : le prochain match, le championnat, le tableau. params.id : le tournoi. */
export function PageTableau({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, recharger } = app
  const [score, setScore] = useState(null)
  const [detail, setDetail] = useState(null)
  const [supprimer, setSupprimer] = useState(false)
  const { agir, erreur, occupe } = useAction(() => { recharger(); allerA('jeux') })
  const tournoi = donnees.tournois.find((t) => t.id === params.id)
  if (!tournoi) return <div className="page">{donnees.pret ? <Empty titre="Ce tournoi n’est plus là." action={<Btn onClick={() => allerA('jeux')}>Voir les jeux</Btn>} /> : <p className="discret">Chargement…</p>}</div>

  const etat = etatTournoi(tournoi)
  const nom = nommer(groupe, moi.id, 'Toi')
  const nomCamp = (i) => (i === null ? 'À venir' : enumerer(tournoi.camps[i].map(nom)))
  const jeu = groupe.disciplines.find((d) => d.id === tournoi.discipline_id)
  const suivant = prochain(etat, tournoi.camps, moi.id)
  const gagnants = etat.champions?.flatMap((i) => tournoi.camps[i])
  const couleur = (i) => styleJoueur(joueurDe(groupe, tournoi.camps[i][0]))
  const jouable = (m) => !groupe.archive_le && etat.aJouer.includes(m)
  const enCours = (m) => donnees.parties.find((p) => p.etat.tournoi?.id === tournoi.id && p.etat.tournoi.match === m.cle)
  const compter = (m) => allerA(...(enCours(m) ? ['partie', { id: enCours(m).id }] : ['compter', { jeu: jeu.id, camps: [tournoi.camps[m.a], tournoi.camps[m.b]], tournoi: { id: tournoi.id, match: m.cle } }]))
  const peutSupprimer = tournoi.cree_par === userId || groupe.membres.some((x) => x.user_id === userId && x.role === 'proprietaire')

  const carte = (m) => (
    <button key={m.cle} type="button" className="rencontre" disabled={!m.resultat && !jouable(m)} onClick={() => (jouable(m) ? setScore(m) : setDetail(m.resultat))}
      aria-label={`${nomCamp(m.a)} contre ${nomCamp(m.b)}${m.resultat ? '' : ', à jouer'}`}>
      {[m.a, m.b].map((i, k) => (
        <span key={k} className={`rencontre__camp${i !== null && m.gagnant === i ? ' rencontre__camp--gagne' : ''}`} style={i === null ? undefined : couleur(i)}>
          <b>{nomCamp(i)}</b>
          <span className="gros">{m.scores?.[k] ?? (m.gagnant === i && i !== null ? 'V' : '')}</span>
        </span>
      ))}
      {m.nul && <span className="discret petit">Égalité{m.cle[0] === 'a' && ' : à rejouer'}</span>}
      {m.resultat?.statut === 'en_attente' && <span className="discret petit">À confirmer par l’adversaire</span>}
    </button>
  )

  const phaseFinale = (
    <section className="pile">
      {tournoi.formule === 'finale' && <><h2>La phase finale</h2><p className="discret">Les {qualifies(tournoi.camps.length)} premiers du championnat.</p></>}
      <div className="tableau">{etat.tours.map((t) => <div key={t.nom} className="tableau__tour"><h3>{t.nom}</h3>{t.matchs.map(carte)}</div>)}</div>
    </section>
  )
  const championnat = (
    <section className="pile">
      <h2>Le championnat</h2>
      <table className="table-tournoi">
        <thead><tr><th scope="col">Place</th><th scope="col">Qui</th><th scope="col">Joués</th><th scope="col">Écart</th><th scope="col">Points</th></tr></thead>
        <tbody>{etat.classement.map((l) => <tr key={l.camp}><td className="gros">{etat.joues ? l.rang : ''}</td><th scope="row">{nomCamp(l.camp)}</th><td>{l.joues}</td><td>{l.ecart > 0 ? `+${l.ecart}` : l.ecart}</td><td className="gros">{l.points}</td></tr>)}</tbody>
      </table>
      <p className="discret petit">Victoire : 3 points. Égalité : 1. À égalité de points, l’écart de score départage.</p>
      <div className="rencontres">{etat.poule.map(carte)}</div>
    </section>
  )

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Tournoi, {jeu?.nom}</PageTitle>
      <p className="discret">{FORMULES.find((f) => f.id === tournoi.formule).nom}. {etat.joues} match{etat.joues > 1 ? 's' : ''} sur {etat.total}.</p>
      {gagnants && (
        <div className="affiche" style={couleur(etat.champions[0])}>
          <span>Le tournoi est fini</span>
          <h1>{enumerer(gagnants.map(nom))} {gagnants.length > 1 ? 'gagnent' : gagnants[0] === moi.id ? 'gagnes' : 'gagne'}</h1>
        </div>
      )}
      {suivant && !groupe.archive_le && (
        <div className="affiche" style={couleur(suivant.a)}>
          <span>{[suivant.a, suivant.b].some((i) => tournoi.camps[i].includes(moi.id)) ? 'À toi de jouer' : 'Prochain match'}</span>
          <h1>{nomCamp(suivant.a)} contre {nomCamp(suivant.b).replace('Toi', 'toi')}</h1>
          <Btn variante="encre" onClick={() => compter(suivant)}>{enCours(suivant) ? 'Reprendre ce match' : 'Compter ce match'}</Btn>
          <Btn variante="lien" onClick={() => setScore(suivant)}>Noter seulement le score</Btn>
        </div>
      )}
      {etat.joues < etat.poule.length ? <>{championnat}{etat.tours.length > 0 && phaseFinale}</> : <>{etat.tours.length > 0 && phaseFinale}{etat.poule.length > 0 && championnat}</>}
      <Erreur>{erreur}</Erreur>
      {peutSupprimer && <Btn variante="danger" disabled={occupe} onClick={() => setSupprimer(true)}>Supprimer le tournoi</Btn>}
      {score && <ModaleScore app={app} tournoi={tournoi} match={score} noms={[nomCamp(score.a), nomCamp(score.b)]} onFermer={() => setScore(null)} />}
      {detail && <DetailResultat resultat={detail} app={app} onFermer={() => setDetail(null)} />}
      <ConfirmDialog ouvert={supprimer} titre="Supprimer le tournoi ?" texte="Les matchs déjà joués restent dans le journal et le classement." libelleConfirmer="Supprimer" onAnnuler={() => setSupprimer(false)} onConfirmer={() => { setSupprimer(false); agir(supprimerTournoi(tournoi.id)) }} />
    </div>
  )
}
