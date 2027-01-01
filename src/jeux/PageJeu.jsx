import { useState } from 'react'
import { exercicesDe } from '../entrainement/exercices.js'
import { AnneesDuJeu } from '../palmares/AnneesDuJeu.jsx'
import { CarteTitre } from '../titres/CarteTitre.jsx'
import { titreDuJeu } from '../titres/titres.js'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { jeuxAnimables, modeleDe, surUneSaison, enTemps, trouverJeu } from './catalogue.js'
import { enBref } from './fiches.js'
import { Regles } from './Regles.jsx'
import { ReglesMaison } from './ReglesMaison.jsx'

/** Un jeu : compter en direct, noter un résultat, lire les règles. params.id : discipline ou idée. */
export function PageJeu({ app, params }) {
  const { groupe, donnees, allerA, retour } = app
  const [id, setId] = useState(params.id)
  const [ecrire, setEcrire] = useState(false)
  const jeu = trouverJeu(groupe.disciplines, donnees.resultats, id)
  if (!jeu) return <div className="page"><Empty titre="Ce jeu n’est plus là." action={<Btn onClick={() => allerA('jeux')}>Voir les jeux</Btn>} /></div>
  const modele = modeleDe(jeu)
  const saison = surUneSaison(jeu)
  const temps = enTemps(jeu)
  const titre = titreDuJeu(donnees.titres, jeu.id)
  const joue = donnees.elo.some((e) => e.discipline_id === jeu.id)

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{jeu.nom}</PageTitle>
      {modele && <p className="discret">{enBref(modele)}</p>}
      {titre && <CarteTitre titre={titre} app={app} />}
      <div className="pile">
        {saison ? (
          <>
            <Btn variante="primaire" onClick={() => allerA('match', { jeu: jeu.id })}>Noter le classement final</Btn>
            <p className="discret">Vous jouez là-bas, le résultat reste ici : à la fin, touche les joueurs du premier au dernier. Ça compte comme un match.</p>
          </>
        ) : <Btn variante="primaire" onClick={() => allerA('compter', { jeu: jeu.id })}>{temps ? 'Lancer le chrono' : 'Compter les points'}</Btn>}
        {jeuxAnimables([jeu]).length > 0 && <Btn variante="primaire" onClick={() => allerA('animer', { jeu: jeu.id })}>Animer : questions et réponses dans l’app</Btn>}
        <div className="rangee">
          {!saison && <Btn className="plein" onClick={() => allerA('match', { jeu: jeu.id })}>Noter un résultat</Btn>}
          {!saison && !temps && <Btn className="plein" onClick={() => allerA('tournoi', { jeu: jeu.id })}>Faire un tournoi</Btn>}
          {exercicesDe(modele?.cle).length > 0 && <Btn className="plein" onClick={() => allerA('entrainement', { jeu: modele.cle })}>M’entraîner en solo</Btn>}
          {joue && <Btn className="plein" onClick={() => allerA('classement', { jeu: jeu.id })}>Le classement</Btn>}
        </div>
      </div>
      <AnneesDuJeu jeu={jeu} app={app} />
      <Regles modele={modele} maison={jeu.regles} />
      {!modele && !jeu.regles && <p className="discret">L’app ne connaît pas encore les règles de ce jeu. Écris les vôtres, tout le groupe les verra.</p>}
      <Btn onClick={() => setEcrire(true)}>{jeu.regles ? 'Changer nos règles' : 'Écrire nos règles à nous'}</Btn>
      {ecrire && <ReglesMaison jeu={jeu} app={app} onFermer={() => setEcrire(false)} onFini={setId} />}
    </div>
  )
}
