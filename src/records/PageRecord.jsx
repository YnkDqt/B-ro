import { useState } from 'react'
import { Btn, Field, PageTitle, Tuile } from '../ui/atomes.jsx'
import { catalogue, categories, chercher, parCategorie } from './catalogue.js'
import { NouveauRecord } from './NouveauRecord.jsx'

/** « Un record de quoi ? » : chercher, choisir, ou inventer le sien. */
export function PageRecord({ app }) {
  const { groupe, allerA, retour } = app
  const [texte, setTexte] = useState('')
  const [creation, setCreation] = useState(false)
  const tout = catalogue(groupe.disciplines)
  const trouves = chercher(tout, texte)
  const choisir = (record) => allerA('marque', { record })

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Un record de quoi ?</PageTitle>
      {creation ? (
        <NouveauRecord nomDepart={texte.trim()} categories={categories(tout)} disciplines={groupe.disciplines} onCreer={choisir} />
      ) : (
        <>
          <Field libelle="Cherche, ou écris le tien" maxLength={30} value={texte} placeholder="Course, pompes, flipper…" autoComplete="off" onChange={(e) => setTexte(e.target.value)} />
          <Btn onClick={() => setCreation(true)}>{texte.trim() ? `Créer « ${texte.trim()} »` : 'Inventer un record'}</Btn>
          {parCategorie(trouves).map((g) => (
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
