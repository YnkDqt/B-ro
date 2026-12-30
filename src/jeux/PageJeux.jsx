import { useState } from 'react'
import { CartePartie } from '../parties/CartePartie.jsx'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, PageTitle, Tuile } from '../ui/atomes.jsx'
import { chercherJeux, JEUX, modeleDe, tousLesJeux } from './catalogue.js'
import { jeuEnBase } from './jeuEnBase.js'

const FAMILLES = [...new Set(JEUX.map((j) => j.famille))]

/** « On joue à quoi ? » : les jeux du groupe, puis tous ceux que l'app connaît. */
export function PageJeux({ app }) {
  const { groupe, donnees, allerA, recharger } = app
  const [texte, setTexte] = useState('')
  const { agir, erreur, occupe } = useAction((id) => { recharger(); allerA('jeu', { id }) })
  const jeux = chercherJeux(tousLesJeux(groupe.disciplines, donnees.resultats), texte)
  const ouvrir = (j) => allerA('jeu', { id: j.id })
  const nouveau = texte.trim()
  const groupes = [
    { nom: 'Vos jeux', liste: jeux.filter((j) => !j.idee) },
    ...FAMILLES.map((f) => ({ nom: f, liste: jeux.filter((j) => j.idee && modeleDe(j).famille === f) })),
  ].filter((g) => g.liste.length)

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
      {groupes.map((g) => (
        <section key={g.nom} className="pile">
          <h2>{g.nom}</h2>
          <div className="rangee">{g.liste.map((j) => <Tuile key={j.id} titre={j.nom} onClick={() => ouvrir(j)} />)}</div>
        </section>
      ))}
    </div>
  )
}
