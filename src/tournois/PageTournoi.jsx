import { useState } from 'react'
import { ELO_DEPART } from '../classements/elo.js'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { enumerer, joueursActifs, nommer } from '../groupes/joueurs.js'
import { tousLesJeux } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { creerTournoi } from '../noyau/base-tournois.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { formerEquipes, melanger } from '../parties/tirage.js'
import { Btn, Choix, Erreur, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { erreurTournoi, FORMULES, nbMatchs, qualifies } from './tableau.js'

const TAILLES = [{ id: 1, nom: 'Chacun pour soi' }, { id: 2, nom: 'Équipes de 2' }, { id: 3, nom: 'Équipes de 3' }]
const TIRAGES = [{ id: 'hasard', nom: 'Au hasard' }, { id: 'niveau', nom: 'Selon le classement' }]

/** Monter un tournoi : à quoi, qui, seul ou en équipes, quelle formule, quel tirage. params.jeu : discipline ou idée, facultatif. */
export function PageTournoi({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats)
  const proposes = jeux.filter((j) => !j.idee || j.id === params.jeu)
  const oublier = useOublier()
  const [jeuId, setJeuId] = useSaisie('jeuId', params.jeu ?? proposes[0]?.id)
  const [qui, setQui] = useSaisie('qui', [moi.id])
  const [taille, setTaille] = useSaisie('taille', 1)
  const [formule, setFormule] = useSaisie('formule', 'arbre')
  const [tirage, setTirage] = useSaisie('tirage', 'hasard')
  const [ordre, setOrdre] = useSaisie('ordre', null) // les camps, une fois tirés
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { oublier(); recharger(); allerA('tableau', { id }) })
  const jeu = jeux.find((j) => j.id === jeuId)
  const nom = nommer(groupe, moi.id, 'Toi')
  const niveau = (id) => Number(donnees.elo.find((e) => e.joueur_id === id && e.discipline_id === jeuId)?.valeur ?? ELO_DEPART)
  const maj = (fn) => (v) => { setErreur(null); setOrdre(null); fn(v) }
  const nb = taille === 1 ? qui.length : Math.floor(qui.length / taille)
  const force = (camp) => camp.reduce((s, id) => s + niveau(id), 0) / camp.length

  /** Les forts d'abord si l'on suit le classement : ils ne se croisent qu'à la fin. */
  function tirer() {
    const camps = formerEquipes(qui, taille, tirage === 'niveau' ? niveau : null)
    const tires = tirage === 'niveau' ? camps.sort((a, b) => force(b) - force(a)) : melanger(camps)
    const msg = erreurTournoi(formule, tires)
    setErreur(msg)
    setOrdre(msg ? null : tires)
  }
  async function lancer() {
    const { id, message } = await jeuEnBase(groupe, jeu)
    return message ? { erreur: { message } } : creerTournoi(groupe.id, id, formule, ordre)
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Un tournoi</PageTitle>
      <Question titre="À quoi ?">
        <Choix libelle="Jeu" options={proposes} valeur={jeuId} onChange={maj(setJeuId)} />
        <Btn variante="lien" onClick={() => allerA('jeux')}>Un autre jeu</Btn>
      </Question>
      <Question titre="Qui joue ?">
        <Puces joueurs={joueursActifs(groupe, moi.id)} choisis={qui} libelle="Joueurs" onChoix={maj((id) => setQui(qui.includes(id) ? qui.filter((x) => x !== id) : [...qui, id]))} />
        <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
        {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      </Question>
      <Question titre="Seul, ou en équipes ?"><Choix libelle="Équipes" options={TAILLES} valeur={taille} onChange={maj(setTaille)} /></Question>
      <Question titre="Quelle formule ?">
        <div className="pile" role="group" aria-label="Formule">
          {FORMULES.map((f) => (
            <button key={f.id} type="button" className="tuile tuile--large" aria-pressed={f.id === formule} onClick={() => maj(setFormule)(f.id)}><b>{f.nom}</b><span>{f.texte}</span></button>
          ))}
        </div>
      </Question>
      <Question titre="Qui affronte qui ?"><Choix libelle="Tirage" options={TIRAGES} valeur={tirage} onChange={maj(setTirage)} /></Question>
      {nb >= 3 && <p className="discret">{nb} {taille === 1 ? 'joueurs' : 'équipes'}, {nbMatchs(formule, nb)} matchs en tout{formule === 'finale' ? `. Les ${qualifies(nb)} premiers passent en phase finale` : ''}.</p>}
      {ordre && (
        <section className="pile" role="status">
          <h2>Le tirage</h2>
          <ol className="etapes">{ordre.map((c) => <li key={c.join()}>{enumerer(c.map(nom))}</li>)}</ol>
        </section>
      )}
      <Erreur>{erreur}</Erreur>
      {ordre ? (
        <div className="pile">
          <Btn variante="primaire" disabled={occupe} onClick={() => agir(lancer())}>Lancer le tournoi</Btn>
          {tirage === 'hasard' && <Btn onClick={tirer}>Retirer au sort</Btn>}
        </div>
      ) : <Btn variante="primaire" className="enregistrer" onClick={tirer}>{tirage === 'hasard' ? 'Tirer au sort' : 'Voir le tirage'}</Btn>}
    </div>
  )
}
