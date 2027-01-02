import { useEffect, useState } from 'react'
import { chargerEntrainements, effacerEntrainement, noterEntrainement } from '../noyau/base-entrainement.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { useEcranAllume } from '../noyau/useEcranAllume.js'
import { BoutonVoix } from '../parties/BoutonVoix.jsx'
import { useVoix } from '../parties/useVoix.js'
import { Btn, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Courbe } from '../ui/Courbe.jsx'
import { EXERCICES, exercicesDe, jeuxEnSolo } from './exercices.js'
import { derouler, recordBattu, statistiques } from './regles.js'
import { Saisie } from './Saisies.jsx'

/** Une séance en cours : la saisie de l'exercice, puis le bilan. */
function Seance({ genre, app, avant, onFinie, onQuitter }) {
  useEcranAllume()
  const [coups, setCoups] = useSaisie('coups', [])
  const exercice = EXERCICES[genre]
  const s = derouler(genre, coups)
  const flechettes = exercice.type === 'x01'
  const voix = useVoix(flechettes && coups.length === 0)
  const jouer = (coup) => {
    setCoups((c) => [...c, coup])
    if (flechettes) voix.annoncer({ moteur: 'x01', options: s.partie.options, avant: s.etat, apres: derouler(genre, [...coups, coup]).etat, coup })
  }
  const { agir, erreur, occupe } = useAction(onFinie)
  const seance = { genre, fleches: s.fleches, touches: s.touches, volee: s.volee, score: s.score }

  return (
    <div className="partie">
      <div className="partie__haut">
        <div><b className="fort">{exercice.nom}</b><span className="discret petit">En solo</span></div>
        {flechettes && <BoutonVoix voix={voix} />}
        <Btn onClick={onQuitter}>Arrêter</Btn>
      </div>
      {!s.fini && <Saisie exercice={exercice} s={s} moi={app.moi} jouer={jouer} />}
      {s.fini && s.perdu && (
        <div className="partie__fin">
          <h1>Éliminé</h1>
          <p className="fort">Trois ratés de suite. Celle-là, on l’oublie.</p>
          <Btn variante="primaire" onClick={() => setCoups([])}>Recommencer</Btn>
        </div>
      )}
      {s.fini && !s.perdu && (
        <div className="partie__fin">
          <h1>{exercice.afficher(exercice.mesure(seance))}</h1>
          <p className="fort">{recordBattu(avant, seance) ? 'Ta meilleure séance. Personne n’a vu, mais nous on sait.' : avant.some((e) => e.genre === genre) ? 'Pas ton record. Encore une ?' : 'Première séance : c’est la marque à battre.'}</p>
          <Erreur>{erreur}</Erreur>
          <Btn variante="primaire" disabled={occupe} onClick={() => agir(noterEntrainement(seance))}>Enregistrer</Btn>
        </div>
      )}
      {coups.length > 0 && <Btn variante="lien" onClick={() => setCoups(coups.slice(0, -1))}>{exercice.type === 'score' ? 'Corriger' : 'Annuler le dernier coup'}</Btn>}
    </div>
  )
}

/** Les exercices d'un jeu, avec ses progrès. */
function Exercices({ jeu, app, entrainements, onChoisir, relire }) {
  const { agir, erreur, occupe } = useAction(relire)
  const derniere = entrainements.findLast((e) => EXERCICES[e.genre]?.jeu === jeu)
  return (
    <>
      <Erreur>{erreur}</Erreur>
      {exercicesDe(jeu).map(([id, x]) => {
        const stats = statistiques(entrainements, id)
        return (
          <section key={id} className="carte">
            <span className="carte__titre">{x.nom}</span>
            <p className="discret">{x.aide}</p>
            {stats && <p><b>Ton record : {stats.record}.</b> Moyenne : {stats.moyenne}{stats.volee ? `, meilleure volée ${stats.volee}` : ''}, sur {stats.nb} séance{stats.nb > 1 ? 's' : ''}.</p>}
            {stats?.nb > 1 && <Courbe series={[{ id, nom: 'Toi', joueur: app.moi, points: stats.points }]} sens={x.sens} format={x.afficher} libelle={`Tes séances : ${x.nom}`} />}
            <Btn onClick={() => onChoisir(id)}>Commencer</Btn>
          </section>
        )
      })}
      {derniere && <Btn variante="danger" disabled={occupe} onClick={() => agir(effacerEntrainement(derniere.id))}>Effacer ma dernière séance ({EXERCICES[derniere.genre].nom})</Btn>}
    </>
  )
}

/** S'entraîner seul : choisir un jeu, puis un exercice. params.jeu : le jeu déjà choisi. */
export function PageEntrainement({ app, params }) {
  const [tour, setTour] = useState(0)
  const [lu, setLu] = useState({ entrainements: [], erreur: null })
  const [genre, setGenre] = useSaisie('genre', null)
  const oublier = useOublier()
  const arreter = () => { oublier(); setGenre(null) }
  const relire = () => { arreter(); setTour((t) => t + 1) }
  useEffect(() => {
    let actif = true
    chargerEntrainements().then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [tour])

  if (genre) return <Seance genre={genre} app={app} avant={lu.entrainements} onFinie={relire} onQuitter={arreter} />
  const jeux = jeuxEnSolo(lu.entrainements)
  const choisi = jeux.find((j) => j.cle === params.jeu)
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>{choisi ? `${choisi.nom} en solo` : 'En solo, à quoi ?'}</PageTitle>
      <p className="discret">Tes séances ne comptent pas au classement, et tu es seul à les voir.</p>
      <Erreur>{messageErreur(lu.erreur)}</Erreur>
      {choisi ? <Exercices jeu={choisi.cle} app={app} entrainements={lu.entrainements} onChoisir={setGenre} relire={relire} /> : (
        <>
          <div className="jeux">
            {jeux.map((j) => (
              <button key={j.cle} type="button" className="jeux__jeu" style={styleJoueur({ couleur: j.couleur })} aria-label={j.nom} onClick={() => app.allerA('entrainement', { jeu: j.cle })}>
                {j.nom}<small>{j.nb ? `${j.nb} séance${j.nb > 1 ? 's' : ''}` : exercicesDe(j.cle).map(([, x]) => x.nom).join(', ')}</small>
              </button>
            ))}
          </div>
          <Btn variante="lien" onClick={() => app.allerA('record')}>Course, pompes, vélo : note plutôt un record</Btn>
        </>
      )}
    </div>
  )
}
