import { useEffect, useState } from 'react'
import { chargerEntrainements, effacerEntrainement, noterEntrainement } from '../noyau/base-entrainement.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { useEcranAllume } from '../noyau/useEcranAllume.js'
import { BoutonVoix } from '../parties/BoutonVoix.jsx'
import { Compteurs } from '../parties/saisies/Compteurs.jsx'
import { SaisieX01 } from '../parties/saisies/X01.jsx'
import { useVoix } from '../parties/useVoix.js'
import { Btn, Erreur, PageTitle } from '../ui/atomes.jsx'
import { Courbe } from '../ui/Courbe.jsx'
import { derouler, GENRES, nomCible, recordBattu, statistiques } from './regles.js'

/** Une séance en cours : la saisie du genre, puis le bilan. */
function Seance({ genre, app, avant, onFinie, onQuitter }) {
  useEcranAllume()
  const [coups, setCoups] = useState([])
  const { moi } = app
  const s = derouler(genre, coups)
  const voix = useVoix(Boolean(s.etat) && coups.length === 0)
  const jouer = (coup) => {
    setCoups((c) => [...c, coup])
    if (s.etat) voix.annoncer({ moteur: 'x01', options: s.options, avant: s.etat, apres: derouler(genre, [...coups, coup]).etat, coup })
  }
  const { agir, erreur, occupe } = useAction(onFinie)
  const seance = { genre, fleches: s.fleches, touches: s.touches, volee: s.volee }
  const { nom, mesure, afficher } = GENRES[genre]
  const cible = nomCible(s.cible)

  return (
    <div className="partie">
      <div className="partie__haut">
        <div><b className="fort">{nom}</b><span className="discret petit">En solo</span></div>
        {s.etat && <BoutonVoix voix={voix} />}
        <Btn onClick={onQuitter}>Arrêter</Btn>
      </div>
      {!s.fini && s.etat && <SaisieX01 partie={{ options: s.options, coups }} etat={s.etat} camps={[{ nom: 'Toi', joueur: moi, joueurs: [moi] }]} jouer={jouer} />}
      {!s.fini && !s.etat && (
        <>
          <Compteurs camps={[{ nom: genre === 'doubles' ? 'Vise le double' : 'Vise', joueur: moi }]} valeurs={[cible]} tour={0}
            dessous={[genre === 'doubles' ? `${s.touches} touchés sur ${s.fleches} fléchettes` : `${s.fleches} fléchettes lancées`]} />
          {genre === 'doubles' ? (
            <>
              <p>Combien de tes 3 fléchettes dedans ?</p>
              <div className="touches touches--4">{[0, 1, 2, 3].map((n) => <button key={n} type="button" className="touche" onClick={() => jouer({ n })}>{n}</button>)}</div>
            </>
          ) : (
            <div className="touches touches--3">
              <button type="button" className="touche" onClick={() => jouer({ n: 0 })}>Raté</button>
              <button type="button" className="touche touche--ok touche--double" onClick={() => jouer({ n: 1 })}>Touché</button>
            </div>
          )}
        </>
      )}
      {s.fini && (
        <div className="partie__fin">
          <h1>{afficher(mesure(seance))}</h1>
          <p className="fort">{recordBattu(avant, seance) ? 'Ta meilleure séance. Personne n’a vu, mais nous on sait.' : avant.some((e) => e.genre === genre) ? 'Pas ton record. Encore une ?' : 'Première séance : c’est la marque à battre.'}</p>
          <Erreur>{erreur}</Erreur>
          <Btn variante="primaire" disabled={occupe} onClick={() => agir(noterEntrainement(seance))}>Enregistrer</Btn>
        </div>
      )}
      {coups.length > 0 && <Btn variante="lien" onClick={() => setCoups(coups.slice(0, -1))}>Annuler {genre === 'doubles' ? 'le dernier double' : 'la dernière fléchette'}</Btn>}
    </div>
  )
}

/** S'entraîner seul : choisir un exercice, voir ses progrès. */
export function PageEntrainement({ app }) {
  const [tour, setTour] = useState(0)
  const [lu, setLu] = useState({ entrainements: [], erreur: null })
  const [genre, setGenre] = useState(null)
  const relire = () => { setGenre(null); setTour((t) => t + 1) }
  const { agir, erreur, occupe } = useAction(relire)
  useEffect(() => {
    let actif = true
    chargerEntrainements().then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [tour])

  if (genre) return <Seance genre={genre} app={app} avant={lu.entrainements} onFinie={relire} onQuitter={() => setGenre(null)} />
  const derniere = lu.entrainements.at(-1)
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Fléchettes en solo</PageTitle>
      <p className="discret">Tes séances ne comptent pas au classement, et tu es seul à les voir.</p>
      <Erreur>{messageErreur(lu.erreur) ?? erreur}</Erreur>
      {Object.entries(GENRES).map(([id, g]) => {
        const stats = statistiques(lu.entrainements, id)
        return (
          <section key={id} className="carte">
            <span className="carte__titre">{g.nom}</span>
            <p className="discret">{g.aide}</p>
            {stats && <p><b>Ton record : {stats.record}.</b> Moyenne : {stats.moyenne}{stats.volee ? `, meilleure volée ${stats.volee}` : ''}, sur {stats.nb} séance{stats.nb > 1 ? 's' : ''}.</p>}
            {stats?.nb > 1 && <Courbe series={[{ id, nom: 'Toi', joueur: app.moi, points: stats.points }]} sens={g.sens} format={g.afficher} libelle={`Tes séances : ${g.nom}`} />}
            <Btn onClick={() => setGenre(id)}>Commencer</Btn>
          </section>
        )
      })}
      {derniere && <Btn variante="danger" disabled={occupe} onClick={() => agir(effacerEntrainement(derniere.id))}>Effacer ma dernière séance ({GENRES[derniere.genre].nom})</Btn>}
    </div>
  )
}
