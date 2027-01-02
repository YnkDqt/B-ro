import { useState } from 'react'
import { Rangs } from '../classements/PageClassement.jsx'
import { lignesPoints } from '../classements/lignes.js'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { cloreOlympiade, supprimerOlympiade } from '../noyau/base-olympiades.js'
import { useAction } from '../noyau/useAction.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { carteClassement } from '../partage/cartes.js'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { ecrireScore } from '../resultats/scores.js'
import { Btn, Choix, ConfirmDialog, Empty, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { BAREME, campsEpreuve, etatOlympiade, GENRES, periode, pointsPour, premiers } from './calcul.js'
import { nomCamp, sansAnimateur } from './camps.js'
import { ModaleEpreuve } from './ModaleEpreuve.jsx'

/** Suivre une olympiade : qui mène, et le programme, modifiable à tout moment. params.id : l'olympiade. */
export function PageProgramme({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, recharger } = app
  const [vue, setVue] = useState('equipes')
  const [regler, setRegler] = useState(null) // { id } : l'épreuve à changer, id null pour une nouvelle
  const [detail, setDetail] = useState(null)
  const [demande, setDemande] = useState(null) // 'clore' ou 'supprimer'
  const { agir, erreur, occupe } = useAction(recharger)
  const { agir: effacer, erreur: erreurEffacer } = useAction(() => { recharger(); allerA('accueil') })
  const o = donnees.olympiades.find((x) => x.id === params.id)
  if (!o) return <div className="page">{donnees.pret ? <Empty titre="Cette olympiade n’est plus là." action={<Btn onClick={() => allerA('accueil')}>Accueil</Btn>} /> : <p className="discret">Chargement…</p>}</div>

  const etat = etatOlympiade(o)
  const nom = nommer(groupe, moi.id, 'Toi')
  const ouverte = !groupe.archive_le && !o.close_le
  const parEquipes = etat.equipes.length > 0 && vue === 'equipes'
  const tete = premiers(etat.individuel)
  const equipesTete = premiers(etat.equipes)
  const peutSupprimer = o.cree_par === userId || groupe.membres.some((x) => x.user_id === userId && x.role === 'proprietaire')
  const resultat = detail && o.epreuves.find((e) => e.id === detail)?.resultat

  function carte(e, i) {
    const camps = campsEpreuve(e)?.toSorted((a, b) => a.rang - b.rang)
    const temps = enTemps(groupe.disciplines.find((d) => d.id === e.discipline_id))
    const concours = donnees.concours.find((c) => c.epreuve_id === e.id && c.statut === 'fini')
    const ouvrir = () => (camps && e.resultat ? setDetail(e.id) : allerA('epreuve', { olympiade: o.id, id: e.id }))
    return (
      <li key={e.id} className={`epreuve${camps ? ' epreuve--notee' : ''}`} style={camps && styleJoueur(joueurDe(groupe, camps[0].joueurs[0]))}>
        <div className="epreuve__haut"><b>{i + 1}. {e.nom}</b>{e.compte_double && <span className="fort">Double</span>}</div>
        <span className="discret">{GENRES.find((g) => g.id === e.genre).nom}{e.note && `. ${e.note}`}{e.resultat?.statut === 'conteste' && '. Résultat à revoir'}{camps && e.resultat?.statut === 'en_attente' && '. À confirmer par un adversaire'}</span>
        {camps?.map((c) => (
          <div key={c.joueurs.join()} className="ligne">
            <span className="gros">{c.rang}</span>
            <span className="ligne__libelle"><b>{nomCamp(c.joueurs, sansAnimateur(o, e).equipes, nom)}</b>{(c.score ?? null) !== null && <span className="discret"> {ecrireScore(c.score, temps)}</span>}</span>
            <b>+{pointsPour(c.rang, e.compte_double)}</b>
          </div>
        ))}
        {e.animateur && (
          <div className="ligne"><span className="ligne__libelle"><b>{nom(e.animateur)}</b><span className="discret"> à l’animation</span></span>{etat.anime[e.id] !== undefined && <b>+{etat.anime[e.id].toLocaleString('fr-FR')}</b>}</div>
        )}
        {(ouverte || (camps && e.resultat) || concours) && (
          <div className="rangee">
            {(ouverte || (camps && e.resultat)) && <Btn variante={camps ? 'secondaire' : 'primaire'} onClick={ouvrir}>{camps ? (e.resultat ? 'Voir le match' : 'Corriger') : 'Jouer ou noter'}</Btn>}
            {concours && <Btn onClick={() => allerA('concours', { id: concours.id })}>Les réponses</Btn>}
            {ouverte && <Btn aria-label={`Modifier : ${e.nom}`} onClick={() => setRegler({ id: e.id })}>Modifier</Btn>}
          </div>
        )}
      </li>
    )
  }

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>{o.nom}</PageTitle>
      <p className="discret">{periode(o)}. {o.participants.length} participants{etat.total > 0 && `, ${etat.notees} épreuve${etat.notees > 1 ? 's' : ''} sur ${etat.total}`}.</p>
      {o.close_le && tete.length > 0 && (
        <div className="affiche" style={styleJoueur(joueurDe(groupe, tete[0].joueur))}>
          <span>C’est fini{equipesTete.length > 0 && `. Équipe gagnante : ${enumerer(equipesTete.map((l) => l.nom))}`}</span>
          <h1>{enumerer(tete.map((l) => nom(l.joueur)))} {tete.length > 1 ? 'gagnent' : tete[0].joueur === moi.id ? 'gagnes' : 'gagne'}</h1>
        </div>
      )}
      {o.close_le && tete.length > 0 && <BoutonPartager carte={carteClassement({
        sur: 'Olympiades', titre: o.nom, groupe, places: etat.individuel.filter((l) => l.points > 0).map((l) => ({ joueurs: [l.joueur], rang: l.rang, texte: `${l.points.toLocaleString('fr-FR')} point${l.points >= 2 ? 's' : ''}` })),
        notes: [periode(o), equipesTete.length > 0 && `Équipe gagnante : ${enumerer(equipesTete.map((l) => l.nom))}`].filter(Boolean),
      })} />}
      {etat.notees > 0 && (
        <section className="pile">
          {etat.equipes.length > 0 && <Choix libelle="Classement" options={[{ id: 'equipes', nom: 'Équipes' }, { id: 'seul', nom: 'Individuel' }]} valeur={vue} onChange={setVue} />}
          <Rangs lignes={lignesPoints(parEquipes ? etat.equipes : etat.individuel)} app={app} />
          <p className="discret petit">{BAREME.slice(0, 3).join(', ')} points pour les trois premiers, puis {BAREME.slice(3).join(', ')} et 1. {parEquipes ? 'À chaque épreuve, une équipe gagne la moyenne des points de ses membres.' : 'En équipe, chacun gagne les points de son équipe.'} Qui anime une épreuve y gagne sa propre moyenne. À égalité, le plus d’épreuves gagnées passe devant.</p>
        </section>
      )}
      <section className="pile">
        <h2>Le programme</h2>
        {o.epreuves.length === 0 && <p className="discret">Rien pour l’instant. Un jeu de l’app, un jeu de piste, des goûts à deviner : à vous de voir.</p>}
        <ol className="epreuves">{o.epreuves.map(carte)}</ol>
        {ouverte && <Btn variante={o.epreuves.length ? 'secondaire' : 'primaire'} onClick={() => setRegler({ id: null })}>Ajouter une épreuve</Btn>}
      </section>
      <Erreur>{erreur ?? erreurEffacer}</Erreur>
      {!groupe.archive_le && (
        <div className="pile">
          {ouverte && <Btn onClick={() => allerA('olympiade', { id: o.id })}>Changer les dates, les participants ou les équipes</Btn>}
          {ouverte && etat.notees > 0 && <Btn disabled={occupe} onClick={() => setDemande('clore')}>C’est fini, place au podium</Btn>}
          {o.close_le && <Btn disabled={occupe} onClick={() => agir(cloreOlympiade(o.id, false))}>Rouvrir</Btn>}
          {peutSupprimer && <Btn variante="danger" onClick={() => setDemande('supprimer')}>Supprimer l’olympiade</Btn>}
        </div>
      )}
      {regler && <ModaleEpreuve olympiade={o} epreuve={o.epreuves.find((e) => e.id === regler.id) ?? null} app={app} onFermer={() => setRegler(null)} />}
      {resultat && <DetailResultat resultat={resultat} app={app} onFermer={() => setDetail(null)} />}
      <ConfirmDialog ouvert={demande === 'clore'} titre="On annonce le podium ?" texte={etat.notees < etat.total ? `Il reste ${etat.total - etat.notees} épreuve${etat.total - etat.notees > 1 ? 's' : ''} sans résultat : elle${etat.total - etat.notees > 1 ? 's ne comptent' : ' ne compte'} pas. Tu pourras rouvrir.` : 'Tu pourras rouvrir si besoin.'} libelleConfirmer="C’est fini" onAnnuler={() => setDemande(null)} onConfirmer={() => { setDemande(null); agir(cloreOlympiade(o.id, true)) }} />
      <ConfirmDialog ouvert={demande === 'supprimer'} titre="Supprimer l’olympiade ?" texte="Le programme et son classement disparaissent, aussi de la Coupe de l’année. Les matchs restent dans le journal." libelleConfirmer="Supprimer" onAnnuler={() => setDemande(null)} onConfirmer={() => { setDemande(null); effacer(supprimerOlympiade(o.id)) }} />
    </div>
  )
}
