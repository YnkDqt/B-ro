import { useState } from 'react'
import { concoursAMontrer } from '../concours/calcul.js'
import { CarteConcours } from '../concours/CarteConcours.jsx'
import { etatSaison } from '../pronos/calcul.js'
import { CartePronos } from '../pronos/CartePronos.jsx'
import { CartePartie } from '../parties/CartePartie.jsx'
import { melanger } from '../parties/tirage.js'
import { useAction } from '../noyau/useAction.js'
import { aVenir } from '../olympiades/calcul.js'
import { CarteOlympiade } from '../olympiades/CarteOlympiade.jsx'
import { jourLocal } from '../noyau/temps.js'
import { CarteTournoi } from '../tournois/CarteTournoi.jsx'
import { tournoisEnCours } from '../tournois/tableau.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question, Tuile } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { chercherJeux, modeleDe, parTheme, quiConviennent, surUneSaison, tousLesJeux } from './catalogue.js'
import { DUREES_CHOIX, enBref } from './fiches.js'
import { jeuEnBase } from './jeuEnBase.js'

const TOUT = 'Tout'
const NOMBRES = [{ id: null, nom: 'Peu importe' }, ...[2, 3, 4, 5, 6, 8, 10].map((n) => ({ id: n, nom: String(n) }))]

/** « On joue à quoi ? » : la bibliothèque, par thème ; dans chacun, les jeux du groupe puis ceux que l'app connaît. */
export function PageJeux({ app }) {
  const { groupe, userId, donnees, allerA, recharger } = app
  const [texte, setTexte] = useState('')
  const [theme, setTheme] = useState(TOUT)
  const [filtre, setFiltre] = useState({ nombre: null, duree: null })
  const [affiner, setAffiner] = useState(false)
  const [tire, setTire] = useState(null)
  const { agir, erreur, occupe } = useAction((id) => { recharger(); allerA('jeu', { id }) })
  const tous = tousLesJeux(groupe.disciplines, donnees.resultats)
  const jeux = chercherJeux(tous, texte)
  const nouveau = texte.trim()
  const rayons = parTheme(texte ? jeux : quiConviennent(jeux, filtre)).filter((t) => texte || theme === TOUT || t.nom === theme)
  const affine = filtre.nombre !== null || filtre.duree !== null
  const changer = (fn) => (v) => { setTire(null); fn(v) }

  /** Un jeu au hasard parmi ceux qui sont affichés et qu'on peut lancer tout de suite, jamais deux fois le même de suite. */
  function choisir() {
    const possibles = rayons.flatMap((t) => t.jeux.filter((j) => !surUneSaison(j)).map((j) => ({ ...j, couleur: t.couleur })))
    const autres = possibles.filter((j) => j.id !== tire?.id)
    const liste = autres.length ? autres : possibles
    setTire(melanger(liste)[0] ?? null)
  }

  async function creer() {
    const { id, message } = await jeuEnBase(groupe, { nom: nouveau, idee: true })
    return { data: id, erreur: message ? { message } : null }
  }

  return (
    <div className="page">
      <PageTitle>On joue à quoi ?</PageTitle>
      {concoursAMontrer(donnees.concours, userId).map((c) => <CarteConcours key={c.id} concours={c} app={app} />)}
      {donnees.parties.map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
      {aVenir(donnees.olympiades, { aujourdhui: jourLocal() }).map((o) => <CarteOlympiade key={o.id} olympiade={o} app={app} />)}
      {donnees.pronos.filter((s) => etatSaison(s) !== 'finie').map((s) => <CartePronos key={s.id} saison={s} app={app} />)}
      {tournoisEnCours(donnees.tournois).map((t) => <CarteTournoi key={t.id} tournoi={t} app={app} />)}
      <Field libelle="Cherche, ou écris le tien" maxLength={30} value={texte} placeholder="Fléchettes, tarot, perudo…" autoComplete="off" onChange={(e) => setTexte(e.target.value)} />
      {nouveau.length > 1 && jeux.length === 0 && <Btn variante="primaire" disabled={occupe} onClick={() => agir(creer())}>Ajouter « {nouveau} »</Btn>}
      <Erreur>{erreur}</Erreur>
      {!texte && (
        <div className="themes" role="group" aria-label="Thème">
          {[TOUT, ...parTheme(tous).map((t) => t.nom)].map((t) => <Tuile key={t} titre={t} actif={t === theme} onClick={() => changer(setTheme)(t)} />)}
        </div>
      )}
      {!texte && (
        <div className="rangee">
          <Btn className="plein" disabled={!rayons.length} onClick={choisir}>{tire ? 'Un autre' : 'Choisis pour nous'}</Btn>
          <Btn aria-expanded={affiner} onClick={() => setAffiner(!affiner)}>{affiner ? 'Fermer' : affine ? 'Affiné' : 'Affiner'}</Btn>
        </div>
      )}
      {(!texte || /^(foot|prono)/i.test(texte.trim())) && <Btn variante="lien" onClick={() => allerA('pronos')}>Pronos foot de la saison</Btn>}
      {!texte && affiner && (
        <div className="pile">
          <Question titre="Vous êtes combien ?"><Choix libelle="Nombre de joueurs" options={NOMBRES} valeur={filtre.nombre} onChange={changer((nombre) => setFiltre({ ...filtre, nombre }))} /></Question>
          <Question titre="Combien de temps ?"><Choix libelle="Durée" options={DUREES_CHOIX} valeur={filtre.duree} onChange={changer((duree) => setFiltre({ ...filtre, duree }))} /></Question>
        </div>
      )}
      {!texte && tire && (
        <button type="button" className="tire" style={styleJoueur({ couleur: tire.couleur })} onClick={() => allerA('jeu', { id: tire.id })}>
          <span>Ce sera</span>
          <b className="tire__nom">{tire.nom}</b>
          {modeleDe(tire) && <span>{modeleDe(tire).but}</span>}
        </button>
      )}
      {!texte && !rayons.length && <p className="discret">Aucun jeu avec ces choix. Enlève un filtre, ou écris le tien en haut.</p>}
      {rayons.map((t) => (
        <section key={t.nom} className="pile">
          <h2>{t.nom}</h2>
          <div className="jeux" style={styleJoueur({ couleur: t.couleur })}>
            {t.jeux.map((j) => {
              const modele = modeleDe(j)
              return <button key={j.id} type="button" className="jeux__jeu" aria-label={j.nom} onClick={() => allerA('jeu', { id: j.id })}>{j.nom}{modele && <small>{enBref(modele, true)}</small>}</button>
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
