import { CarteConcours } from '../concours/CarteConcours.jsx'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { enTemps, modeleDe } from '../jeux/catalogue.js'
import { noterEpreuve } from '../noyau/base-olympiades.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { lireTemps } from '../records/valeurs.js'
import { OrdreArrivee } from '../resultats/OrdreArrivee.jsx'
import { campsDepuisPlaces } from '../resultats/places.js'
import { tempsMelanges } from '../resultats/scores.js'
import { Btn, Empty, Erreur, PageTitle, Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { campsEpreuve, GENRES } from './calcul.js'
import { campsPrevus, comptable, depuisPersonnes, enPersonnes, sansAnimateur } from './camps.js'

/** Jouer une épreuve : la compter dans l'app, ou donner l'ordre. params : { olympiade, id }. */
export function PageEpreuve({ app, params }) {
  const o = app.donnees.olympiades.find((x) => x.id === params.olympiade)
  const epreuve = o?.epreuves.find((e) => e.id === params.id)
  if (!epreuve) return <div className="page">{app.donnees.pret ? <Empty titre="Cette épreuve n’est plus au programme." action={<Btn onClick={app.retour}>Retour</Btn>} /> : <p className="discret">Chargement…</p>}</div>
  return <Noter app={app} olympiade={o} epreuve={epreuve} />
}

function Noter({ app, olympiade, epreuve: e }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const o = { id: olympiade.id, ...sansAnimateur(olympiade, e) }
  const notes = campsEpreuve(e)
  const concours = donnees.concours.find((c) => c.epreuve_id === e.id && c.statut !== 'fini')
  const oublier = useOublier()
  const [camps, setCamps] = useSaisie('camps', () => { const c = campsPrevus(e, o, notes); return e.genre === 'melange' && !c.length ? [[], []] : c })
  const [places, setPlaces] = useSaisie('places', () => [...(notes ?? [])].sort((a, b) => a.rang - b.rang).map((c) => ({ joueur: c.joueurs.join(), place: c.rang, score: null })))
  const { agir, erreur, setErreur, occupe } = useAction(() => { oublier(); recharger(); retour() })
  const nom = nommer(groupe, moi.id, 'Toi')
  const discipline = groupe.disciplines.find((d) => d.id === e.discipline_id)
  const temps = enTemps(discipline)
  const formes = camps.filter((c) => c.length)
  const enCours = donnees.parties.find((p) => p.etat.epreuve?.id === e.id)
  const compter = () => allerA(...(enCours ? ['partie', { id: enCours.id }] : ['compter', { jeu: discipline.id, ...(formes.length > 1 && { camps: formes }), epreuve: { id: e.id, olympiade: o.id } }]))
  const ranger = (i) => (id) => {
    setErreur(null)
    setPlaces([])
    setCamps(camps.map((c, k) => (k === i ? (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]) : c)))
  }

  function enregistrer() {
    if (places.length < 2) return setErreur('Il en faut au moins deux au classement.')
    if (places.some((p) => p.temps && !lireTemps(p.temps))) return setErreur('Un des temps n’existe pas : pas plus de 59 secondes.')
    const classes = campsDepuisPlaces(places.map((p) => ({ ...p, score: p.temps ? lireTemps(p.temps) : null })))
    if (tempsMelanges(classes)) return setErreur('Quelqu’un a un meilleur temps que celui classé devant lui.')
    agir(noterEpreuve(e.id, depuisPersonnes(classes)))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{e.nom}</PageTitle>
      <p className="discret">{GENRES.find((g) => g.id === e.genre).nom}{e.compte_double && ', compte double'}{e.animateur && `. ${nommer(groupe, moi.id, 'Toi')(e.animateur)} à l’animation`}{e.note && `. ${e.note}`}</p>
      {concours ? <CarteConcours concours={concours} app={app} /> : !notes && (!e.animateur || e.animateur === moi.id) && <Btn onClick={() => allerA('animer', { epreuve: e.id })}>Animer : questions et réponses dans l’app</Btn>}
      {e.genre === 'melange' && (
        <Question titre="Qui est avec qui ?">
          {camps.map((c, i) => (
            <div key={i} className="equipe" style={styleJoueur(joueurDe(groupe, c[0]))}>
              <b>Équipe {i + 1}</b>
              <Puces joueurs={o.participants.map((id) => joueurDe(groupe, id)).filter(Boolean)} choisis={c} pris={camps.flatMap((x, k) => (k === i ? [] : x))} libelle={`Équipe ${i + 1}`} onChoix={ranger(i)} />
            </div>
          ))}
          {camps.length < 10 && <Btn variante="lien" onClick={() => setCamps([...camps, []])}>Une équipe de plus</Btn>}
        </Question>
      )}
      {discipline && (enCours || comptable(modeleDe(discipline), e.genre, formes)) && (
        <>
          <Btn variante="primaire" onClick={compter}>{enCours ? 'Reprendre la partie' : temps ? 'Lancer le chrono' : 'Compter les points'}</Btn>
          <h2>Ou donner seulement le résultat</h2>
        </>
      )}
      {(e.genre !== 'melange' || formes.length > 1) && (
        <OrdreArrivee titre={`Touche ${camps.every((c) => c.length < 2) ? 'les joueurs' : 'les équipes'}, du premier au dernier`} joueurs={enPersonnes(formes, groupe, o.equipes, nom)} places={places} temps={temps} onChange={(p) => { setErreur(null); setPlaces(p) }} />
      )}
      <p className="discret">Pas besoin de classer les absents : ils n’ont pas de points.</p>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>Enregistrer</Btn>
      {!discipline && notes && <Btn variante="danger" disabled={occupe} onClick={() => agir(noterEpreuve(e.id, null))}>Effacer ce résultat</Btn>}
    </div>
  )
}
