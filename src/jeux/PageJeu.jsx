import { useState } from 'react'
import { exercicesDe } from '../entrainement/exercices.js'
import { joueursActifs } from '../groupes/joueurs.js'
import { anneesDuJeu } from '../palmares/calcul.js'
import { AnneesDuJeu } from '../palmares/AnneesDuJeu.jsx'
import { BlocSaison } from '../saisons/BlocSaison.jsx'
import { saisonAConfirmer, saisonDuJeu } from '../saisons/calcul.js'
import { CarteTitre } from '../titres/CarteTitre.jsx'
import { titreDuJeu } from '../titres/titres.js'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { jeuxAnimables, modeleDe, surUneSaison, enTemps, trouverJeu } from './catalogue.js'
import { enBref } from './fiches.js'
import { Regles } from './Regles.jsx'
import { ReglesMaison } from './ReglesMaison.jsx'

/** Un jeu : compter en direct, noter un résultat, lire les règles. params.id : discipline ou idée ; params.champions : s'ouvre sur ses champions ; params.cible : qui vient de me prendre le titre. */
export function PageJeu({ app, params }) {
  const { groupe, moi, donnees, allerA, retour } = app
  const [id, setId] = useState(params.id)
  const [ecrire, setEcrire] = useState(false)
  const jeu = trouverJeu(groupe.disciplines, donnees.resultats, id)
  if (!jeu) return <div className="page"><Empty titre="Ce jeu n’est plus là." action={<Btn onClick={() => allerA('jeux')}>Voir les jeux</Btn>} /></div>
  const modele = modeleDe(jeu)
  const saison = surUneSaison(jeu)
  const temps = enTemps(jeu)
  const titre = titreDuJeu(donnees.titres, jeu.id)
  const voleur = !groupe.archive_le && params.cible !== moi.id && joueursActifs(groupe, moi.id).find((j) => j.id === params.cible)
  const enCours = saisonDuJeu(donnees.saisons, jeu.id)
  const attente = saisonAConfirmer(donnees.saisons, jeu.id)
  const lancerSaison = () => allerA('lancerSaison', { jeu, noms: [...anneesDuJeu(donnees.annees, donnees.resultats, jeu, donnees.saisons), ...(attente ? [attente] : [])].map((a) => a.nom) })
  const joue = donnees.elo.some((e) => e.discipline_id === jeu.id)

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{jeu.nom}</PageTitle>
      {modele && <p className="discret">{enBref(modele)}</p>}
      {titre && <CarteTitre titre={titre} app={app} />}
      {voleur && <Btn variante="primaire" onClick={() => allerA('defi', { cible: voleur.id, quoi: jeu.id })}>Revanche contre {voleur.nom}</Btn>}
      <div className="pile">
        {enCours && saison && <BlocSaison saison={enCours} jeu={jeu} app={app} />}
        {saison && !enCours && (
          <>
            {!groupe.archive_le && <Btn variante="primaire" onClick={lancerSaison}>Lancer la saison</Btn>}
            <Btn onClick={() => allerA('match', { jeu: jeu.id })}>Noter le classement final</Btn>
            <p className="discret">Vous jouez là-bas, le résultat reste ici. Lancée, la saison s’affiche dans « En cours » ; à la fin, son classement compte comme un match.</p>
          </>
        )}
        {!saison && <Btn variante={voleur ? 'secondaire' : 'primaire'} onClick={() => allerA('compter', { jeu: jeu.id })}>{temps ? 'Lancer le chrono' : 'Compter les points'}</Btn>}
        {jeuxAnimables([jeu]).length > 0 && <Btn variante="primaire" onClick={() => allerA('animer', { jeu: jeu.id })}>Animer : questions et réponses dans l’app</Btn>}
        <div className="rangee">
          {!saison && <Btn className="plein" onClick={() => allerA('match', { jeu: jeu.id })}>Noter un résultat</Btn>}
          {!saison && !temps && <Btn className="plein" onClick={() => allerA('tournoi', { jeu: jeu.id })}>Faire un tournoi</Btn>}
          {!saison && !enCours && !groupe.archive_le && <Btn className="plein" onClick={lancerSaison}>Lancer une saison</Btn>}
          {exercicesDe(modele?.cle).length > 0 && <Btn className="plein" onClick={() => allerA('entrainement', { jeu: modele.cle })}>M’entraîner en solo</Btn>}
          {joue && <Btn className="plein" onClick={() => allerA('classement', { jeu: jeu.id })}>Le classement</Btn>}
        </div>
      </div>
      {attente && <p role="status"><b>{attente.nom} est finie.</b> Le champion entre au palmarès dès qu’un pote confirme le classement.</p>}
      {enCours && !saison && <BlocSaison saison={enCours} jeu={jeu} app={app} />}
      <AnneesDuJeu jeu={jeu} app={app} vise={params.champions} />
      <Regles modele={modele} maison={jeu.regles} />
      {!modele && !jeu.regles && <p className="discret">L’app ne connaît pas encore les règles de ce jeu. Écris les vôtres, tout le groupe les verra.</p>}
      <Btn onClick={() => setEcrire(true)}>{jeu.regles ? 'Changer nos règles' : 'Écrire nos règles à nous'}</Btn>
      {ecrire && <ReglesMaison jeu={jeu} app={app} onFermer={() => setEcrire(false)} onFini={setId} />}
    </div>
  )
}
