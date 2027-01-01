import { useState } from 'react'
import { CartePartie } from '../parties/CartePartie.jsx'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, PageTitle, Tuile } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { chercherJeux, parTheme, tousLesJeux } from './catalogue.js'
import { jeuEnBase } from './jeuEnBase.js'

const TOUT = 'Tout'

/** « On joue à quoi ? » : la bibliothèque, par thème ; dans chacun, les jeux du groupe puis ceux que l'app connaît. */
export function PageJeux({ app }) {
  const { groupe, donnees, allerA, recharger } = app
  const [texte, setTexte] = useState('')
  const [theme, setTheme] = useState(TOUT)
  const { agir, erreur, occupe } = useAction((id) => { recharger(); allerA('jeu', { id }) })
  const tous = tousLesJeux(groupe.disciplines, donnees.resultats)
  const jeux = chercherJeux(tous, texte)
  const nouveau = texte.trim()
  const rayons = parTheme(jeux).filter((t) => texte || theme === TOUT || t.nom === theme)

  async function creer() {
    const { id, message } = await jeuEnBase(groupe, { nom: nouveau, idee: true })
    return { data: id, erreur: message ? { message } : null }
  }

  return (
    <div className="page">
      <PageTitle>On joue à quoi ?</PageTitle>
      {donnees.parties.map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
      <Field libelle="Cherche, ou écris le tien" maxLength={30} value={texte} placeholder="Fléchettes, tarot, perudo…" autoComplete="off" onChange={(e) => setTexte(e.target.value)} />
      {nouveau.length > 1 && jeux.length === 0 && <Btn variante="primaire" disabled={occupe} onClick={() => agir(creer())}>Ajouter « {nouveau} »</Btn>}
      <Erreur>{erreur}</Erreur>
      {!texte && (
        <div className="themes" role="group" aria-label="Thème">
          {[TOUT, ...parTheme(tous).map((t) => t.nom)].map((t) => <Tuile key={t} titre={t} actif={t === theme} onClick={() => setTheme(t)} />)}
        </div>
      )}
      {rayons.map((t) => (
        <section key={t.nom} className="pile">
          <h2>{t.nom}</h2>
          <div className="jeux" style={styleJoueur({ couleur: t.couleur })}>{t.jeux.map((j) => <button key={j.id} type="button" className="jeux__jeu" onClick={() => allerA('jeu', { id: j.id })}>{j.nom}</button>)}</div>
        </section>
      ))}
    </div>
  )
}
