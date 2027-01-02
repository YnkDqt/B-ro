import { useState } from 'react'
import { ELO_DEPART } from '../classements/elo.js'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { enumerer, joueursActifs, majuscule, nommer } from '../groupes/joueurs.js'
import { exercicesDe } from '../entrainement/exercices.js'
import { compteursDe, modeleDe, tousLesJeux } from '../jeux/catalogue.js'
import { optionsDe } from '../jeux/compteurs.js'
import { ouvrirPartie } from '../noyau/base-parties.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Choix, Empty, Erreur, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { ENJEUX, enjeuDe } from '../paris/enjeux.js'
import { ListeGages } from '../paris/ListeGages.jsx'
import { ChampsParcours } from './ChampsParcours.jsx'
import { parcoursSaisi } from './course.js'
import { erreurDepart } from './partie.js'
import { faireEquipes, melanger } from './tirage.js'

const EQUIPES = [{ id: 'choix', nom: 'On choisit' }, { id: 'hasard', nom: 'Au hasard' }, { id: 'niveau', nom: 'Équilibrées' }]

/** Avant de compter : quelle façon, qui joue, qui commence, pour quoi. params.jeu : discipline ou idée ; params.camps : les mêmes joueurs qu'avant, pour une revanche ; params.tournoi : { id, match }, les camps sont alors fixés ; params.epreuve : { id, olympiade }, le résultat y prendra place. */
export function PageCompter({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const jeu = tousLesJeux(groupe.disciplines, donnees.resultats).find((j) => j.id === params.jeu)
  const { tournoi } = params
  const modele = jeu && modeleDe(jeu)
  const compteurs = compteursDe(modele).filter((c) => !tournoi || (!(c.min > 2) && (c.camps !== 'solo' || params.camps.every((x) => x.length === 1))))
  const oublier = useOublier()
  const [compteurId, setCompteurId] = useSaisie('compteurId', ((params.camps?.length > 2 && compteurs.find((c) => c.camps !== 'deux')) || compteurs[0]).id)
  const [choisies, setChoisies] = useSaisie('choisies', {})
  const [enEquipes, setEnEquipes] = useSaisie('enEquipes', Boolean(params.camps?.some((c) => c.length > 1)))
  const [solo, setSolo] = useSaisie('solo', params.camps?.flat() ?? [moi.id])
  const [duo, setDuo] = useSaisie('duo', params.camps?.length === 2 ? params.camps : [[moi.id], []])
  const [tirage, setTirage] = useSaisie('tirage', 'choix') // comment les deux équipes se font
  const [commence, setCommence] = useState(null)
  const [parcours, setParcours] = useSaisie('parcours', {})
  const [enjeu, setEnjeu] = useSaisie('enjeu', null)
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { oublier(); recharger(); allerA('partie', { id }) })
  if (!jeu) return <div className="page"><Empty titre="Ce jeu n’est plus là." action={<Btn onClick={() => allerA('jeux')}>Voir les jeux</Btn>} /></div>

  const compteur = compteurs.find((c) => c.id === compteurId)
  const options = optionsDe(compteur, choisies)
  const course = compteur.moteur === 'chrono' // tout le monde part ensemble : personne ne commence
  const joueurs = joueursActifs(groupe, moi.id)
  const deux = compteur.camps === 'deux' || (compteur.camps === 'choix' && enEquipes)
  const basculer = (liste, id) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id])
  const maj = (fn) => (id) => { setErreur(null); setCommence(null); fn(id) }
  const nom = nommer(groupe, moi.id)
  const niveau = (id) => Number(donnees.elo.find((e) => e.joueur_id === id && e.discipline_id === jeu.id)?.valeur ?? ELO_DEPART)
  const tirees = deux && tirage !== 'choix'
  const tirer = (liste, mode) => { setSolo(liste); setDuo(faireEquipes(liste, mode === 'niveau' ? niveau : null)) }

  function changerTirage(mode) {
    setErreur(null)
    setCommence(null)
    setTirage(mode)
    if (mode !== 'choix') tirer(tirees ? solo : duo.flat(), mode)
  }
  /** Le premier de la liste commence. */
  function tirerQuiCommence() {
    const ordre = melanger(deux ? duo : solo)
    if (deux) setDuo(ordre)
    else setSolo(ordre)
    setCommence(deux ? enumerer(ordre[0].map(nom)) : nom(ordre[0]))
  }

  function commencer() {
    const camps = deux ? duo : solo.map((id) => [id])
    const msg = erreurDepart(compteur, camps)
    if (msg) return setErreur(msg)
    if (enjeu === 'gage' && !donnees.ideesGages.length) return setErreur('Ajoute au moins un gage à votre liste.')
    const trace = options.allure ? parcoursSaisi(parcours, options.allure) : {}
    if (trace.erreur) return setErreur(trace.erreur)
    agir(ouvrirPartie(groupe.id, {
      jeu: { id: jeu.id, nom: jeu.nom, idee: Boolean(jeu.idee), modele: jeu.modele ?? null }, nom: jeu.nom, compteur: compteur.nom, moteur: compteur.moteur, options, camps, coups: [], enjeu, ...(trace.parcours && { parcours: trace.parcours }), ...(tournoi && { tournoi }), ...(params.epreuve && { epreuve: params.epreuve }),
    }))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{jeu.nom}</PageTitle>
      {exercicesDe(modele?.cle).length > 0 && !tournoi && <Btn onClick={() => allerA('entrainement', { jeu: modele.cle })}>Personne sous la main ? Joue en solo</Btn>}
      {compteurs.length > 1 && (
        <Question titre="On compte comment ?">
          <Choix libelle="Compteur" options={compteurs} valeur={compteurId} onChange={(id) => { setErreur(null); setCompteurId(id); setChoisies({}) }} />
        </Question>
      )}
      {tournoi && <p className="fort">Match de tournoi : {enumerer(params.camps[0].map(nom))} contre {enumerer(params.camps[1].map(nom))}</p>}
      {compteur.camps === 'choix' && !tournoi && (
        <Choix libelle="Équipes" options={[{ id: false, nom: 'Chacun pour soi' }, { id: true, nom: 'Deux équipes' }]} valeur={enEquipes} onChange={setEnEquipes} />
      )}
      {deux && !tournoi && <Question titre="Les équipes"><Choix libelle="Former les équipes" options={EQUIPES} valeur={tirage} onChange={changerTirage} /></Question>}
      {tirees && (
        <>
          <Question titre="Qui joue ?">
            <Puces joueurs={joueurs} choisis={solo} libelle="Joueurs" onChoix={maj((id) => tirer(basculer(solo, id), tirage))} />
          </Question>
          {duo[1].length > 0 && <p className="fort" role="status">{majuscule(enumerer(duo[0].map(nom)))} contre {enumerer(duo[1].map(nom))}</p>}
          {tirage === 'niveau' && !solo.some((id) => niveau(id) !== ELO_DEPART) && <p className="discret">Personne n’est encore classé à ce jeu : c’est du hasard.</p>}
        </>
      )}
      {!tirees && !tournoi && (deux ? [0, 1].map((k) => (
        <Question key={k} titre={k ? 'Contre' : course ? 'D’un côté' : 'D’un côté (commence)'}>
          <Puces joueurs={joueurs} choisis={duo[k]} pris={duo[1 - k]} libelle={k ? 'Deuxième équipe' : 'Première équipe'}
            onChoix={maj((id) => setDuo(duo.map((c, i) => (i === k ? basculer(c, id) : c))))} />
        </Question>
      )) : (
        <Question titre={course ? 'Qui participe ?' : 'Qui joue ? Touche dans l’ordre'}>
          <Puces joueurs={joueurs} choisis={solo} numeros={!course} libelle={course ? 'Participants' : 'Joueurs, dans l’ordre'} onChoix={maj((id) => setSolo(basculer(solo, id)))} />
        </Question>
      ))}
      <div className="rangee rangee--serree">
        {!tournoi && <Btn onClick={() => setAjout(!ajout)} aria-expanded={ajout}>Il manque quelqu’un</Btn>}
        {tirees && <Btn disabled={solo.length < 2} onClick={() => { setCommence(null); tirer(solo, tirage) }}>Retirer au sort</Btn>}
        {deux && !course && !tirees && !tournoi && <Btn onClick={() => { setCommence(null); setDuo([duo[1], duo[0]]) }}>Inverser les côtés</Btn>}
        {!course && <Btn disabled={deux ? duo.some((c) => !c.length) : solo.length < 2} onClick={tirerQuiCommence}>Qui commence ?</Btn>}
      </div>
      {commence && <p className="fort" role="status">{commence === 'toi' ? 'Tu commences.' : `${majuscule(commence)} ${/ et /.test(commence) ? 'commencent' : 'commence'}.`}</p>}
      {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      {options.allure && <ChampsParcours champs={parcours} allure={options.allure} onChange={(c) => { setErreur(null); setParcours(c) }} />}
      {compteur.options.map((o) => (
        <Question key={o.cle} titre={o.titre}><Choix libelle={o.titre} options={o.choix} valeur={options[o.cle]} onChange={(v) => setChoisies({ ...choisies, [o.cle]: v })} /></Question>
      ))}
      <Question titre="On joue pour quoi ?">
        <Choix libelle="Enjeu" options={ENJEUX} valeur={enjeu} onChange={(id) => { setErreur(null); setEnjeu(id) }} />
        {enjeu && <p className="discret">{enjeuDe(enjeu).texte}</p>}
        {enjeu === 'gage' && (donnees.ideesGages.length ? <Btn variante="lien" onClick={() => allerA('gages')}>Voir vos {donnees.ideesGages.length > 1 ? `${donnees.ideesGages.length} gages` : 'gages'}</Btn> : <ListeGages app={app} />)}
      </Question>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={commencer}>C’est parti</Btn>
    </div>
  )
}
