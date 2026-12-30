import { useState } from 'react'
import { montrerIdees, renommerCategorie } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { catalogue, categories, contenuCategorie, parCategorie } from '../records/catalogue.js'
import { NouveauRecord } from '../records/NouveauRecord.jsx'
import { recordEnBase } from '../records/recordEnBase.js'
import { ReglerRecord } from '../records/ReglerRecord.jsx'
import { Btn, Erreur, Field, Modal, PageTitle } from '../ui/atomes.jsx'
import { Ranges } from './Ranges.jsx'

function RenommerCategorie({ nom, app, onFermer }) {
  const [texte, setTexte] = useState(nom)
  const { agir, erreur, setErreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  const nouveau = texte.trim()
  const fusion = nouveau !== nom && categories(catalogue(app.groupe)).includes(nouveau)

  function enregistrer(e) {
    e.preventDefault()
    if (nouveau.length < 2) return setErreur('Son nom fait 2 caractères au moins.')
    const { ids, idees } = contenuCategorie(app.groupe, nom)
    agir(renommerCategorie(app.groupe.id, ids, idees, nouveau))
  }
  return (
    <Modal ouvert titre={`Renommer « ${nom} »`} onFermer={onFermer}>
      <form className="pile" noValidate onSubmit={enregistrer}>
        <Field libelle="Nom de la catégorie" maxLength={30} value={texte} onChange={(e) => { setErreur(null); setTexte(e.target.value) }}
          aide={fusion ? 'Cette catégorie existe déjà : les deux seront réunies.' : 'Tous ses records suivent.'} />
        <Erreur>{erreur}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe || nouveau === nom}>Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  )
}

/** Records du groupe, rangés par catégorie : créer, renommer, déplacer, retirer. */
export function ReglerRecords({ app }) {
  const { groupe, retour, recharger } = app
  const [renommer, setRenommer] = useState(null)
  const [regler, setRegler] = useState(null)
  const [creation, setCreation] = useState(null)
  const { agir, erreur, occupe } = useAction(() => { setCreation(null); recharger() })
  const tout = catalogue(groupe)

  const creer = (record) => agir(recordEnBase(groupe.id, record).then(({ id, message }) => ({ data: id, erreur: message ? { message } : null })))

  return (
    <div className="page page--large">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Records et catégories</PageTitle>
      <Btn variante="primaire" onClick={() => setCreation({ categorie: '' })}>Créer un record ou une catégorie</Btn>
      <div className="grille">{parCategorie(tout).map((g) => (
        <section key={g.nom} className="carte">
          <div className="ligne">
            <h2 className="ligne__libelle">{g.nom}</h2>
            <Btn aria-label={`Renommer la catégorie ${g.nom}`} onClick={() => setRenommer(g.nom)}>Renommer</Btn>
          </div>
          <div className="rangee">{g.records.map((r) => <Btn key={r.id} aria-label={`Régler ${r.nom}`} onClick={() => setRegler(r)}>{r.nom}</Btn>)}</div>
          <Btn variante="lien" onClick={() => setCreation({ categorie: g.nom })}>Ajouter un record ici</Btn>
        </section>
      ))}</div>
      <p className="discret">Touche un record pour le changer de catégorie ou le retirer du mur.</p>
      {groupe.idees_cachees.length > 0 && <Btn variante="lien" onClick={() => agir(montrerIdees(groupe.id))}>Remettre les idées retirées ({groupe.idees_cachees.length})</Btn>}
      <Ranges disciplines={groupe.disciplines.filter((d) => d.mode === 'performance' && d.archivee)} onChange={recharger} />

      {renommer && <RenommerCategorie nom={renommer} app={app} onFermer={() => setRenommer(null)} />}
      {regler && <ReglerRecord record={regler} app={app} onFermer={() => setRegler(null)} />}
      <Modal ouvert={Boolean(creation)} titre="Un nouveau record" onFermer={() => setCreation(null)}>
        <NouveauRecord nomDepart="" categorieDepart={creation?.categorie} categories={categories(tout)} disciplines={groupe.disciplines} mot="Créer" occupe={occupe} onCreer={creer} />
        <Erreur>{erreur}</Erreur>
        <Btn onClick={() => setCreation(null)}>Retour</Btn>
      </Modal>
    </div>
  )
}
