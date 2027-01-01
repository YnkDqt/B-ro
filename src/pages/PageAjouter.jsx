import { useState } from 'react'
import { concoursAMontrer } from '../concours/calcul.js'
import { CarteConcours } from '../concours/CarteConcours.jsx'
import { tousLesJeux } from '../jeux/catalogue.js'
import { CartePartie } from '../parties/CartePartie.jsx'
import { ModaleSoiree } from '../resultats/ModaleSoiree.jsx'
import { Btn, PageTitle, Tuile } from '../ui/atomes.jsx'

const NB_JEUX = 4

/** Le bouton « + » : lancer une partie, noter un record, ou raconter ce qui est déjà joué. */
export function PageAjouter({ app }) {
  const { groupe, userId, allerA, retour, donnees, recharger } = app
  const [soiree, setSoiree] = useState(false)
  const enCours = donnees.soiree && !donnees.soiree.fin
  const recents = tousLesJeux(groupe.disciplines, donnees.resultats).filter((j) => donnees.resultats.some((r) => r.discipline_id === j.id)).slice(0, NB_JEUX)
  const carte = (page, titre, texte, classe) => (
    <button type="button" className={`jouer__carte ${classe}`} onClick={() => allerA(page)}><span className="gros">{titre}</span><span>{texte}</span></button>
  )
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Fermer</Btn>}>On fait quoi ?</PageTitle>
      {concoursAMontrer(donnees.concours, userId).map((c) => <CarteConcours key={c.id} concours={c} app={app} />)}
      {donnees.parties.map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
      <div className="pile">
        {carte('jeux', 'Lancer une partie', 'Choisir un jeu et compter les points', 'jouer__carte--match')}
        {recents.length > 0 && (
          <div className="rangee" role="group" aria-label="Vos derniers jeux">
            {recents.map((j) => <Tuile key={j.id} titre={j.nom} onClick={() => allerA('compter', { jeu: j.id })} />)}
          </div>
        )}
      </div>
      {carte('record', 'Nouveau record', 'Course, pompes, ce que tu veux', 'jouer__carte--record')}
      <div className="jouer__cartes">
        <Btn onClick={() => allerA('match')}>Partie déjà jouée</Btn>
        <Btn onClick={() => allerA('tournoi')}>Faire un tournoi</Btn>
        <Btn onClick={() => allerA('animer')}>Animer un concours</Btn>
        <Btn onClick={() => allerA('olympiade')}>Des olympiades</Btn>
        <Btn onClick={() => allerA('defi')}>Défier un pote</Btn>
        <Btn onClick={() => allerA('pari')}>Parier</Btn>
        <Btn onClick={() => allerA('pronos')}>Pronos foot</Btn>
        {!enCours && <Btn onClick={() => setSoiree(true)}>Lancer une soirée</Btn>}
      </div>
      <Btn variante="lien" onClick={() => allerA('entrainement')}>M’entraîner en solo</Btn>
      <ModaleSoiree ouvert={soiree} groupe={groupe} onFermer={() => setSoiree(false)} onLancee={() => { recharger(); allerA('accueil') }} />
    </div>
  )
}
