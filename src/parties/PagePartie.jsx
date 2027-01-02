import { useMemo, useState } from 'react'
import { joueurDe } from '../groupes/joueurs.js'
import { modeleDe } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { Regles } from '../jeux/Regles.jsx'
import { abandonnerPartie, conclurePartie } from '../noyau/base-parties.js'
import { chargerNotes, retirerNote } from '../noyau/base-tournois.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { enjeuDe } from '../paris/enjeux.js'
import { bravoMatch, inverser } from '../resultats/phrases.js'
import { Btn, Empty, Erreur, Modal } from '../ui/atomes.jsx'
import { BoutonVoix } from './BoutonVoix.jsx'
import { campsFinaux, rejouer } from './moteurs/index.js'
import { nomsCamps } from './partie.js'
import { SaisieBowling, SaisieMolkky } from './saisies/Lancers.jsx'
import { SaisieChrono } from './saisies/Chrono.jsx'
import { SaisieCricket } from './saisies/Cricket.jsx'
import { SaisieEchanges } from './saisies/Echanges.jsx'
import { SaisieManches } from './saisies/Manches.jsx'
import { SaisieX01 } from './saisies/X01.jsx'
import { SaisieYams } from './saisies/Yams.jsx'
import { usePartie } from './usePartie.js'
import { useVoix } from './useVoix.js'

const SAISIES = {
  x01: SaisieX01, cricket: SaisieCricket, echanges: SaisieEchanges, tennis: SaisieEchanges, manches: SaisieManches,
  molkky: SaisieMolkky, yams: SaisieYams, bowling: SaisieBowling, chrono: SaisieChrono,
}

/** La partie en direct : le compteur du jeu, les règles sous la main, et le résultat au bout. params.id : la partie. */
export function PagePartie({ app, params }) {
  const { groupe, moi, allerA, recharger } = app
  const { partie, statut, alerte, erreur: erreurLecture, attente, jouer, annuler } = usePartie(params.id)
  const flechettes = partie?.moteur === 'x01' || partie?.moteur === 'cricket'
  const course = partie?.moteur === 'chrono'
  const voix = useVoix(flechettes && statut === 'en_cours' && partie.coups.length === 0)
  const [modale, setModale] = useState(null)
  const etat = useMemo(() => (partie ? rejouer(partie) : null), [partie])
  const { agir, erreur, occupe } = useAction(({ camps, jeuId, resultatId }) => {
    recharger()
    const suite = partie.epreuve ? { mot: 'Voir l’olympiade', vers: 'programme', versParams: { id: partie.epreuve.olympiade }, revanche: undefined } : partie.tournoi ? { mot: 'Voir le tournoi', vers: 'tableau', versParams: { id: partie.tournoi.id }, revanche: undefined } : {}
    allerA('bravo', { parcours: partie.parcours, ...bravoMatch({ resultatId, camps, temps: course, jeu: partie.nom, jeuId, groupe, moiId: moi.id, revanche: { partie: { ...partie, jeu: { ...partie.jeu, id: jeuId, idee: false }, camps: inverser(partie.camps), coups: [] } } }), ...suite })
  })
  const { agir: abandonner, erreur: erreurAbandon, occupe: abandonEnCours } = useAction(() => { recharger(); allerA('accueil') })

  if (erreurLecture) return <div className="page"><Empty titre="Partie introuvable." texte={messageErreur(erreurLecture)} action={<Btn onClick={() => allerA('accueil')}>Accueil</Btn>} /></div>
  if (!partie) return <div className="page page--saisie"><p className="discret">Chargement…</p></div>
  if (statut !== 'en_cours') {
    return <div className="page page--saisie"><Empty titre="Cette partie est terminée." texte={alerte} action={<Btn variante="primaire" onClick={() => { recharger(); allerA('accueil') }}>Voir l’accueil</Btn>} /></div>
  }

  const noms = nomsCamps(partie, groupe, moi.id)
  const camps = partie.camps.map((c, i) => ({ nom: noms[i], joueur: joueurDe(groupe, c[0]), joueurs: c.map((id) => joueurDe(groupe, id)) }))
  const discipline = groupe.disciplines.find((d) => d.id === partie.jeu.id)
  const Saisie = SAISIES[partie.moteur]
  const finaux = campsFinaux(partie, etat)
  const gagnants = finaux.map((c, i) => (c.rang === 1 ? noms[i] : null)).filter(Boolean)

  const notable = course ? finaux.some((c) => c.score !== null) : partie.coups.length > 0

  const lancer = (coup) => {
    jouer(coup)
    if (flechettes) voix.annoncer({ moteur: partie.moteur, options: partie.options, avant: etat, apres: rejouer({ ...partie, coups: [...partie.coups, coup] }), coup })
  }

  async function conclure() {
    const { id: jeuId, message } = await jeuEnBase(groupe, discipline ?? { ...partie.jeu, idee: true })
    if (message) return { erreur: { message } }
    const { data: resultatId, erreur: err } = await conclurePartie(params.id, jeuId, finaux)
    return { data: { camps: finaux, jeuId, resultatId }, erreur: err }
  }

  /** Mes photos de la partie partent avec elle. */
  async function quitter() {
    const { notes } = await chargerNotes(params.id)
    for (const n of notes.filter((x) => x.auteur === app.userId)) {
      const { erreur: err } = await retirerNote(n)
      if (err) return { erreur: err }
    }
    return abandonnerPartie(params.id)
  }

  return (
    <div className="partie">
      <div className="partie__haut">
        <div><b className="fort">{partie.nom}</b><span className="discret petit">{partie.compteur}{partie.enjeu && `. Enjeu : ${enjeuDe(partie.enjeu)?.nom.toLowerCase()}`}</span></div>
        {flechettes && <BoutonVoix voix={voix} />}
        <Btn onClick={() => setModale('regles')}>Règles</Btn>
        <Btn onClick={() => setModale('fin')}>Fin</Btn>
      </div>
      {alerte && <p role="status">{alerte}</p>}
      {attente && <p className="discret" role="status">Pas de réseau. Les points sont gardés sur ce téléphone et partiront dès qu’il revient.</p>}
      {etat.note && !etat.fini && <p className="partie__note" role="status">{etat.note}</p>}
      <Saisie partie={partie} etat={etat} camps={camps} jouer={lancer} />
      {etat.fini && (
        <div className="partie__fin">
          <h1>{gagnants.length === camps.length ? 'Égalité.' : gagnants[0] === 'Toi' && gagnants.length === 1 ? 'Tu gagnes !' : `Victoire : ${gagnants.join(', ')}`}</h1>
          <Erreur>{erreur}</Erreur>
          <Btn variante="primaire" disabled={occupe} onClick={() => agir(conclure())}>Enregistrer le résultat</Btn>
        </div>
      )}
      {partie.coups.length > 0 && <Btn variante="lien" onClick={annuler}>{flechettes ? 'Annuler la dernière fléchette' : course ? 'Annuler la dernière touche' : 'Annuler le dernier coup'}</Btn>}

      <Modal ouvert={modale === 'regles'} titre={`Règles : ${partie.nom}`} onFermer={() => setModale(null)} actions={<Btn variante="primaire" onClick={() => setModale(null)}>On reprend</Btn>}>
        <Regles modele={modeleDe(discipline ?? partie.jeu)} maison={discipline?.regles} />
        {!modeleDe(discipline ?? partie.jeu) && !discipline?.regles && <p className="discret">Pas encore de règles écrites pour ce jeu.</p>}
      </Modal>
      <Modal ouvert={modale === 'fin'} titre="On s’arrête là ?" onFermer={() => setModale(null)}>
        <p className="discret">Tu peux aussi faire une pause : la partie t’attend sur l’accueil, avec un mot ou une photo du plateau si tu veux.</p>
        <Erreur>{erreur ?? erreurAbandon}</Erreur>
        <Btn onClick={() => { recharger(); allerA('pause', { id: params.id }) }}>Faire une pause</Btn>
        {notable && <Btn variante="primaire" disabled={occupe} onClick={() => agir(conclure())}>{course && !etat.fini ? 'Enregistrer, les autres ont abandonné' : 'Enregistrer le score actuel'}</Btn>}
        <Btn variante="danger" disabled={abandonEnCours} onClick={() => abandonner(quitter())}>Abandonner sans rien noter</Btn>
      </Modal>
    </div>
  )
}
