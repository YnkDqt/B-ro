import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { monEcart } from '../moi/bilan.js'
import { useMoi } from '../moi/useMoi.js'
import { dateCourte } from '../noyau/temps.js'
import { BlocChampions } from '../palmares/BlocChampions.jsx'
import { championnats } from '../palmares/championnats.js'
import { Btn, Field, PageTitle, Tuile } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { catalogue, chercher, parCategorie } from './catalogue.js'
import { recordActuel } from './regles.js'
import { Valeur } from './Valeur.jsx'
import { detailTrail } from './valeurs.js'

/** Un record tenu, à la couleur de son détenteur, avec ma marque en face si ce n'est pas moi. */
function CaseRecord({ record, actuel, persos, app }) {
  const { groupe, moi, allerA } = app
  const ecart = monEcart(persos, record, actuel, moi.id)
  return (
    <button type="button" className="mur__record" style={styleJoueur(joueurDe(groupe, actuel.joueur_id))} onClick={() => allerA('fiche', { id: record.id })}>
      <span><b>{record.nom}</b><span>{nommer(groupe, moi.id, 'Toi')(actuel.joueur_id)}, {[dateCourte(actuel.realise_le), detailTrail(actuel)].filter(Boolean).join(', ')}</span>{ecart && <span>{ecart}</span>}</span>
      <Valeur valeur={actuel.valeur} record={record} />
    </button>
  )
}

/** Le mur : les champions, les records tenus, par famille puis par distance ; une recherche ; les idées, repliées. */
export function PageMur({ app }) {
  const { groupe, donnees, allerA } = app
  const [texte, setTexte] = useState('')
  const [idees, setIdees] = useState(false)
  const { persos } = useMoi(app)
  const trouves = chercher(catalogue(groupe), texte).map((record) => ({ ...record, actuel: recordActuel(donnees.historique, record.id) }))
  const tenus = trouves.filter((r) => r.actuel)
  const rois = chercher(championnats(app), texte)
  const libres = trouves.filter((r) => !r.actuel)
  const cherche = texte.trim() !== ''
  const ouvertes = idees || cherche
  const ouvrir = ({ actuel: _, ...record }) => (record.idee ? allerA('marque', { record }) : allerA('fiche', { id: record.id }))
  return (
    <div className="page page--large">
      <PageTitle>Les records</PageTitle>
      <Field libelle="Cherche un record" type="search" maxLength={30} value={texte} placeholder="10 km, pompes…" autoComplete="off" onChange={(e) => setTexte(e.target.value)} />
      <BlocChampions liste={rois} app={app} />
      {parCategorie(tenus).map((g) => (
        <section key={g.nom} className="pile">
          <h2>{g.nom}</h2>
          <div className="mur">{g.records.map(({ actuel, ...r }) => <CaseRecord key={r.id} record={r} actuel={actuel} persos={persos} app={app} />)}</div>
        </section>
      ))}
      {tenus.length === 0 && !(cherche && rois.length) && <p className="discret">{cherche ? 'Aucun record tenu à ce nom.' : 'Personne ne tient encore de record. Le premier qui en note un avec une photo le prend.'}</p>}
      <div className="rangee">
        <Btn variante="primaire" onClick={() => allerA('record')}>Nouveau record</Btn>
        <Btn onClick={() => allerA('reglerRecords')}>Catégories</Btn>
      </div>
      {libres.length > 0 && (
        <section className="pile">
          {!cherche && <Btn aria-expanded={ouvertes} onClick={() => setIdees(!idees)}>{ouvertes ? 'Cacher les idées' : `Idées de records à prendre (${libres.length})`}</Btn>}
          {ouvertes && parCategorie(libres).map((g) => (
            <div key={g.nom} className="pile">
              <h3>{g.nom}</h3>
              <div className="rangee">{g.records.map((r) => <Tuile key={r.id} titre={r.nom} onClick={() => ouvrir(r)} />)}</div>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
