import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { dateCourte } from '../noyau/temps.js'
import { Btn, Choix, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { catalogue, categories } from './catalogue.js'
import { recordActuel } from './regles.js'
import { Valeur } from './Valeur.jsx'
import { detailTrail } from './valeurs.js'

const TOUT = 'Tout'

/** Une case du mur : la couleur du détenteur, ou des pointillés si personne ne l'a. */
export function CaseRecord({ record, app }) {
  const { groupe, moi, donnees, allerA } = app
  const actuel = recordActuel(donnees.historique, record.id)
  if (!actuel) {
    return (
      <button type="button" className="mur__record mur__record--libre" onClick={() => (record.idee ? allerA('marque', { record }) : allerA('fiche', { id: record.id }))}>
        <span><b>{record.nom}</b><span className="discret">Personne pour l’instant</span></span><span className="gros">À prendre</span>
      </button>
    )
  }
  return (
    <button type="button" className="mur__record" style={styleJoueur(joueurDe(groupe, actuel.joueur_id))} onClick={() => allerA('fiche', { id: record.id })}>
      <span><b>{record.nom}</b><span>{nommer(groupe, moi.id, 'Toi')(actuel.joueur_id)}, {[dateCourte(actuel.realise_le), detailTrail(actuel)].filter(Boolean).join(', ')}</span></span>
      <Valeur valeur={actuel.valeur} record={record} />
    </button>
  )
}

export function PageMur({ app }) {
  const [categorie, setCategorie] = useState(TOUT)
  const tout = catalogue(app.groupe)
  const pris = (r) => Number(Boolean(recordActuel(app.donnees.historique, r.id)))
  const visibles = tout.filter((r) => categorie === TOUT || r.categorie === categorie)
    .sort((a, b) => pris(b) - pris(a) || Number(Boolean(a.idee)) - Number(Boolean(b.idee)))
  return (
    <div className="page page--large">
      <PageTitle>Le mur des records</PageTitle>
      <Choix libelle="Catégorie" options={[TOUT, ...categories(tout)].map((c) => ({ id: c, nom: c }))} valeur={categorie} onChange={setCategorie} />
      <div className="rangee">
        <Btn variante="primaire" className="plein" onClick={() => app.allerA('record')}>Ajouter un record</Btn>
        <Btn onClick={() => app.allerA('reglerRecords')}>Catégories</Btn>
      </div>
      <div className="mur">{visibles.map((r) => <CaseRecord key={r.id} record={r} app={app} />)}</div>
    </div>
  )
}
