import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueursActifs } from '../groupes/joueurs.js'
import { compteursDe, modeleDe, tousLesJeux } from '../jeux/catalogue.js'
import { optionsDe } from '../jeux/compteurs.js'
import { ouvrirPartie } from '../noyau/base-parties.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Empty, Erreur, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { erreurDepart } from './partie.js'

/** Au hasard, sans biais (Fisher-Yates). */
function melanger(liste) {
  const t = [...liste]
  for (let i = t.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [t[i], t[k]] = [t[k], t[i]] }
  return t
}

/** Avant de compter : quelle façon, qui joue, en combien. params.jeu : discipline ou idée ; params.camps : les mêmes joueurs qu'avant, pour une revanche. */
export function PageCompter({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const jeu = tousLesJeux(groupe.disciplines, donnees.resultats).find((j) => j.id === params.jeu)
  const compteurs = compteursDe(jeu && modeleDe(jeu))
  const [compteurId, setCompteurId] = useState(compteurs[0].id)
  const [choisies, setChoisies] = useState({})
  const [enEquipes, setEnEquipes] = useState(Boolean(params.camps?.some((c) => c.length > 1)))
  const [solo, setSolo] = useState(params.camps?.flat() ?? [moi.id])
  const [duo, setDuo] = useState(params.camps?.length === 2 ? params.camps : [[moi.id], []])
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { recharger(); allerA('partie', { id }) })
  if (!jeu) return <div className="page"><Empty titre="Ce jeu n’est plus là." action={<Btn onClick={() => allerA('jeux')}>Voir les jeux</Btn>} /></div>

  const compteur = compteurs.find((c) => c.id === compteurId)
  const options = optionsDe(compteur, choisies)
  const joueurs = joueursActifs(groupe, moi.id)
  const deux = compteur.camps === 'deux' || (compteur.camps === 'choix' && enEquipes)
  const basculer = (liste, id) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id])
  const maj = (fn) => (id) => { setErreur(null); fn(id) }

  function commencer() {
    const camps = deux ? duo : solo.map((id) => [id])
    const msg = erreurDepart(compteur, camps)
    if (msg) return setErreur(msg)
    agir(ouvrirPartie(groupe.id, {
      jeu: { id: jeu.id, nom: jeu.nom, idee: Boolean(jeu.idee), modele: jeu.modele ?? null }, nom: jeu.nom, compteur: compteur.nom, moteur: compteur.moteur, options, camps, coups: [],
    }))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{jeu.nom}</PageTitle>
      {modeleDe(jeu)?.cle === 'flechettes' && <Btn onClick={() => allerA('entrainement')}>Personne sous la main ? Joue en solo</Btn>}
      <Question titre="On compte comment ?">
        <Choix libelle="Compteur" options={compteurs} valeur={compteurId} onChange={(id) => { setErreur(null); setCompteurId(id); setChoisies({}) }} />
      </Question>
      {compteur.camps === 'choix' && (
        <Choix libelle="Équipes" options={[{ id: false, nom: 'Chacun pour soi' }, { id: true, nom: 'Deux équipes' }]} valeur={enEquipes} onChange={setEnEquipes} />
      )}
      {deux ? [0, 1].map((k) => (
        <Question key={k} titre={k ? 'Contre' : 'D’un côté (commence)'}>
          <Puces joueurs={joueurs} choisis={duo[k]} pris={duo[1 - k]} libelle={k ? 'Deuxième équipe' : 'Première équipe'}
            onChoix={maj((id) => setDuo(duo.map((c, i) => (i === k ? basculer(c, id) : c))))} />
        </Question>
      )) : (
        <Question titre="Qui joue ? Touche dans l’ordre">
          <Puces joueurs={joueurs} choisis={solo} numeros libelle="Joueurs, dans l’ordre" onChoix={maj((id) => setSolo(basculer(solo, id)))} />
        </Question>
      )}
      <div className="rangee rangee--serree">
        <Btn onClick={() => setAjout(!ajout)} aria-expanded={ajout}>Il manque quelqu’un</Btn>
        <Btn onClick={() => (deux ? setDuo([duo[1], duo[0]]) : setSolo(melanger(solo)))}>{deux ? 'Inverser les côtés' : 'Tirer l’ordre au sort'}</Btn>
      </div>
      {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      {compteur.options.map((o) => (
        <Question key={o.cle} titre={o.titre}><Choix libelle={o.titre} options={o.choix} valeur={options[o.cle]} onChange={(v) => setChoisies({ ...choisies, [o.cle]: v })} /></Question>
      ))}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={commencer}>C’est parti</Btn>
    </div>
  )
}
