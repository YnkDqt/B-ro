import { useState } from 'react'
import { tousLesJeux } from '../jeux/catalogue.js'
import { CartePartie } from '../parties/CartePartie.jsx'
import { ModaleSoiree } from '../resultats/ModaleSoiree.jsx'
import { Btn, PageTitle } from '../ui/atomes.jsx'

const NB_JEUX = 5

/** Le bouton « Jouer » : choisir un jeu et compter en direct, ou noter ce qui est déjà joué. */
export function PageJouer({ app }) {
  const { groupe, allerA, retour, donnees, recharger } = app
  const [soiree, setSoiree] = useState(false)
  const enCours = donnees.soiree && !donnees.soiree.fin
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats).slice(0, NB_JEUX)
  const carte = (page, titre, texte, classe = '') => (
    <button type="button" className={`jouer__carte ${classe}`} onClick={() => allerA(page)}><span className="gros">{titre}</span><span>{texte}</span></button>
  )
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Fermer</Btn>}>On joue à quoi ?</PageTitle>
      {donnees.parties.map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
      <div className="jouer__jeux">
        {jeux.map((j) => <button key={j.id} type="button" className="jouer__jeu" onClick={() => allerA('compter', { jeu: j.id })}>{j.nom}</button>)}
        <button type="button" className="jouer__jeu jouer__jeu--autre" onClick={() => allerA('jeux')}>Un autre jeu</button>
      </div>
      <h2>C’est déjà joué ?</h2>
      <div className="jouer__cartes">
        {carte('match', 'Noter un match', 'Qui a gagné, contre qui', 'jouer__carte--match')}
        {carte('record', 'J’ai fait un record', 'Course, pompes, n’importe quoi', 'jouer__carte--record')}
        {carte('defi', 'Je défie quelqu’un', 'À relever plus tard')}
        {carte('pari', 'On parie', 'Avec un gage à la clé')}
      </div>
      <Btn onClick={() => allerA('entrainement')}>M’entraîner aux fléchettes, en solo</Btn>
      {!enCours && <Btn onClick={() => setSoiree(true)}>Lancer une soirée</Btn>}
      <ModaleSoiree ouvert={soiree} groupe={groupe} onFermer={() => setSoiree(false)} onLancee={() => { recharger(); allerA('accueil') }} />
    </div>
  )
}
