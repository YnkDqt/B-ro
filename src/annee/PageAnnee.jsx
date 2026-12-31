import { useState } from 'react'
import { joueursActifs } from '../groupes/joueurs.js'
import { Btn, Choix, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Jeton } from '../ui/joueur.jsx'
import { CarteAnnuel } from './CarteAnnuel.jsx'
import { MesAnnuels } from './MesAnnuels.jsx'
import { anneeActive, anneesOuvertes, dansGroupe, miens } from './regles.js'

/** Les objectifs de l'année : les miens, puis ceux que la bande partage ici. params.annee facultatif. */
export function PageAnnee({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, retour } = app
  const { annuels } = donnees
  const [annee, setAnnee] = useState(params.annee ?? anneeActive(annuels))
  const annees = [...new Set([...annuels.map((o) => o.annee), ...anneesOuvertes()])].sort((a, b) => a - b)
  const liste = miens(annuels, userId, annee)
  const partages = dansGroupe(annuels, groupe.id, annee)
  const potes = joueursActifs(groupe, moi.id).filter((j) => j.id !== moi.id && partages.some((o) => o.user_id === j.user_id))
  const ouverte = anneesOuvertes().includes(annee)

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Objectifs {annee}</PageTitle>
      {annees.length > 1 && <Choix libelle="Année" options={annees.map((a) => ({ id: a, nom: String(a) }))} valeur={annee} onChange={setAnnee} />}
      <h2>Les tiens</h2>
      {liste.length === 0 && <p className="discret">{ouverte ? 'Rien encore. Descendre sous un temps, courir 1\u00a0000\u00a0km, finir un marathon : à quoi tu t’engages ?' : 'Tu n’en avais pas fixé.'}</p>}
      <MesAnnuels app={app} liste={liste} />
      {ouverte && !groupe.archive_le && <Btn variante="primaire" onClick={() => allerA('fixer', { annee })}>Fixer un objectif</Btn>}
      <h2>La bande</h2>
      {potes.length === 0 && <p className="discret">Personne d’autre n’a partagé d’objectif ici. Lance le mouvement.</p>}
      {potes.map((j) => (
        <section key={j.id} className="pile" style={styleJoueur(j)}>
          <button type="button" className="nouvelle" onClick={() => allerA('pote', { id: j.id })}><Jeton joueur={j} /><b className="fort">{j.nom}</b></button>
          {partages.filter((o) => o.user_id === j.user_id).map((o) => <CarteAnnuel key={o.id} objectif={o} />)}
        </section>
      ))}
    </div>
  )
}
