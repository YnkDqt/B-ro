import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { FormerEquipes } from '../groupes/FormerEquipes.jsx'
import { joueurDe, joueursActifs } from '../groupes/joueurs.js'
import { jeuxAnimables, modeleDe, tousLesJeux } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { enregistrerConcours } from '../noyau/base-concours.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { campsPrevus, sansAnimateur } from '../olympiades/camps.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question, Tuile } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'

const AUTRE = 'autre'
const A_VOIX_HAUTE = ['karaoke', 'cuisine', 'blindtest']
const REPONSES = [{ id: true, nom: 'Chacun écrit dans l’app' }, { id: false, nom: 'À voix haute' }]
const COMPTE = [{ id: true, nom: 'Comme un match' }, { id: false, nom: 'Juste pour s’amuser' }]
const camp = (c) => ({ id: c.id, nom: c.nom ?? '', joueurs: c.joueurs })

/**
 * Préparer un concours que j'anime : quoi, qui joue, comment on répond. Les questions viennent après.
 * params : { jeu } (facultatif), { epreuve } d'une olympiade, ou { concours } déjà préparé, à changer.
 */
export function PageAnimer({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const avant = params.concours
  const olympiade = donnees.olympiades.find((o) => o.epreuves.some((e) => e.id === params.epreuve))
  const epreuve = olympiade?.epreuves.find((e) => e.id === params.epreuve)
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats)
  const animables = jeuxAnimables(jeux)
  const oublier = useOublier()
  const [s, setS] = useSaisie('s', () => {
    if (avant) return { nom: avant.nom, ecrit: avant.ecrit, compte: true, jeu: null, participants: avant.camps.flatMap((c) => c.joueurs), equipes: avant.camps.some((c) => c.nom || c.joueurs.length > 1) ? avant.camps.map(camp) : [] }
    const jeu = jeux.find((j) => j.id === (epreuve?.discipline_id ?? params.jeu)) ?? null
    const sans = olympiade && sansAnimateur(olympiade, { animateur: moi.id })
    return {
      nom: epreuve?.nom ?? jeu?.nom ?? '', ecrit: !A_VOIX_HAUTE.includes(jeu && modeleDe(jeu)?.cle), compte: true, jeu: jeu?.id ?? null,
      participants: sans?.participants ?? joueursActifs(groupe, moi.id).map((j) => j.id).filter((id) => id !== moi.id),
      equipes: epreuve?.genre === 'equipes' ? campsPrevus(epreuve, sans, null).map((joueurs) => ({ nom: sans.equipes.find((e) => e.joueurs === joueurs).nom, joueurs })) : [],
    }
  })
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { oublier(); recharger(); if (avant) retour(); else allerA('concours', { id }) })
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }
  const actifs = joueursActifs(groupe, moi.id).filter((j) => j.id !== moi.id)
  const joueurs = [...actifs, ...s.participants.filter((id) => !actifs.some((j) => j.id === id)).map((id) => joueurDe(groupe, id)).filter(Boolean)]
  const participer = (id) => maj(s.participants.includes(id)
    ? { participants: s.participants.filter((x) => x !== id), equipes: s.equipes.map((e) => ({ ...e, joueurs: e.joueurs.filter((x) => x !== id) })) }
    : { participants: [...s.participants, id] })
  const choisir = (j) => maj({ jeu: j?.id ?? AUTRE, nom: j?.nom ?? '', ecrit: !A_VOIX_HAUTE.includes(j && modeleDe(j)?.cle) })

  async function enregistrer() {
    const nom = s.nom.trim()
    if (nom.length < 2) return { erreur: { message: 'Donne un nom à ce concours.' } }
    const camps = s.equipes.length ? s.equipes.map((e) => ({ ...e, nom: e.nom.trim() }))
      : s.participants.map((id) => ({ id: avant?.camps.find((c) => c.joueurs.length === 1 && c.joueurs[0] === id)?.id, nom: '', joueurs: [id] }))
    if (camps.length < 2) return { erreur: { message: 'Il faut au moins deux joueurs, en plus de toi.' } }
    if (camps.some((c) => !c.joueurs.length)) return { erreur: { message: 'Une équipe est vide.' } }
    let disciplineId = null
    if (!avant && !epreuve && s.compte) {
      const { id, message } = await jeuEnBase(groupe, jeux.find((j) => j.id === s.jeu) ?? { nom, idee: true })
      if (message) return { erreur: { message } }
      disciplineId = id
    }
    return enregistrerConcours(groupe.id, { id: avant?.id ?? null, disciplineId, epreuveId: epreuve?.id ?? null, nom, ecrit: s.ecrit, camps })
  }

  const choixJeu = !avant && !epreuve && !params.jeu
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{avant ? 'Changer le concours' : 'Tu animes'}</PageTitle>
      {!avant && <p className="discret">Tu prépares les questions et tu donnes les points. Tu ne joues pas, et personne d’autre ne voit les réponses avant toi.</p>}
      {choixJeu && (
        <Question titre="C’est quoi ?">
          <div className="rangee" role="group" aria-label="Genre de concours">
            {animables.map((j) => <Tuile key={j.id} titre={j.nom} actif={s.jeu === j.id} onClick={() => choisir(j)} />)}
            <Tuile titre="Autre chose" actif={s.jeu === AUTRE} onClick={() => choisir(null)} />
          </div>
        </Question>
      )}
      {(!choixJeu || s.jeu) && (
        <>
          <Field libelle="Son nom" maxLength={s.jeu === AUTRE && s.compte ? 30 : 40} value={s.nom} placeholder="Les épices du réveillon" onChange={(e) => maj({ nom: e.target.value })} />
          <Question titre="Qui joue ?">
            <Puces joueurs={joueurs} choisis={s.participants} libelle="Joueurs" onChoix={participer} />
            <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
            {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
          </Question>
          <Question titre="Seul ou en équipes ?">
            <FormerEquipes joueurs={joueurs.filter((j) => s.participants.includes(j.id))} equipes={s.equipes} sans="Chacun pour soi" onChange={(equipes) => maj({ equipes })} />
          </Question>
          <Question titre="On répond comment ?">
            <Choix libelle="Réponses" options={REPONSES} valeur={s.ecrit} onChange={(ecrit) => maj({ ecrit })} />
            <p className="discret">{s.ecrit ? 'Chacun répond sur son téléphone. Pour qui n’a pas de compte, n’importe qui peut écrire à sa place.' : 'Personne n’écrit : tu donnes les points toi-même, et tout le monde voit le classement.'}</p>
          </Question>
          {!avant && !epreuve && (
            <Question titre="Ça compte au classement ?"><Choix libelle="Classement" options={COMPTE} valeur={s.compte} onChange={(compte) => maj({ compte })} /></Question>
          )}
          <Erreur>{erreur}</Erreur>
          <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={() => agir(enregistrer())}>{avant ? 'Enregistrer' : 'Passer aux questions'}</Btn>
        </>
      )}
    </div>
  )
}
