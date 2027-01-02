import { useState } from 'react'
import { nommer } from '../groupes/joueurs.js'
import { Btn, Field, PageTitle, Tuile } from '../ui/atomes.jsx'
import { catalogue, categories, chercher, parCategorie } from './catalogue.js'
import { NouveauRecord } from './NouveauRecord.jsx'
import { recordActuel } from './regles.js'
import { afficherValeur } from './valeurs.js'

/** « Un record de quoi ? » : chercher, choisir, ou inventer le sien. params.depart : un temps déjà connu ({ champs, jour }), on ne montre que les records au temps. */
export function PageRecord({ app, params }) {
  const { groupe, moi, donnees, allerA, retour } = app
  const [texte, setTexte] = useState('')
  const [creation, setCreation] = useState(false)
  const { depart } = params
  const tout = catalogue(groupe).filter((r) => !depart || (r.unite === 'temps' && r.sens === 'min'))
  const trouves = chercher(tout, texte)
  const nom = nommer(groupe, moi.id, 'Toi')
  const pris = trouves.map((record) => ({ record, actuel: recordActuel(donnees.historique, record.id) })).filter((x) => x.actuel)
  const libres = trouves.filter((r) => !pris.some((x) => x.record === r))
  const choisir = (record) => allerA('marque', { record, depart })

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{depart ? 'C’était sur quelle distance ?' : 'Un record de quoi ?'}</PageTitle>
      {creation ? (
        <NouveauRecord nomDepart={texte.trim()} categories={categories(tout)} disciplines={groupe.disciplines} onCreer={choisir} />
      ) : (
        <>
          <Field libelle="Cherche, ou écris le tien" maxLength={30} value={texte} placeholder="Course, pompes, flipper…" autoComplete="off" onChange={(e) => setTexte(e.target.value)} />
          <Btn onClick={() => setCreation(true)}>{texte.trim() ? `Créer « ${texte.trim()} »` : 'Inventer un record'}</Btn>
          {pris.length > 0 && (
            <div className="pile">
              <h2>À battre</h2>
              <div>
                {pris.map(({ record, actuel }) => (
                  <button key={record.id} type="button" className="ligne ligne--haute" onClick={() => choisir(record)}>
                    <span className="ligne__libelle"><b>{record.nom}</b><small className="discret">{nom(actuel.joueur_id)}</small></span>
                    <span className="gros">{afficherValeur(actuel.valeur, record)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {parCategorie(libres).map((g) => (
            <div key={g.nom} className="pile">
              <h2>{g.nom}</h2>
              <div className="rangee">{g.records.map((r) => <Tuile key={r.id} titre={r.nom} onClick={() => choisir(r)} />)}</div>
            </div>
          ))}
        </>
      )}
      {creation && <Btn variante="lien" onClick={() => setCreation(false)}>Revenir à la liste</Btn>}
    </div>
  )
}
