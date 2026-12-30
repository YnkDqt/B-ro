import { useState } from 'react'
import { ajouterDiscipline, cacherIdee, modifierDiscipline } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'
import { CATEGORIE_LIBRE, catalogue, categories } from './catalogue.js'
import { ChoixCategorie } from './ChoixCategorie.jsx'

/** Changer un record de catégorie, ou le retirer du mur. Une idée est créée au passage. */
export function ReglerRecord({ record, app, onFermer, onRetire }) {
  const [categorie, setCategorie] = useState(record.categorie ?? CATEGORIE_LIBRE)
  const { agir, erreur, setErreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  const { agir: retirer, erreur: erreurRetrait } = useAction(() => { onFermer(); app.recharger(); onRetire?.() })

  function enregistrer() {
    if (categorie.trim().length < 2) return setErreur('Écris le nom de la catégorie (2 caractères au moins).')
    if (record.idee) return agir(ajouterDiscipline(app.groupe.id, { ...record, categorie: categorie.trim() }))
    agir(modifierDiscipline(record.id, { categorie: categorie.trim() }))
  }
  return (
    <Modal ouvert titre={record.nom} onFermer={onFermer}>
      <ChoixCategorie categories={categories(catalogue(app.groupe.disciplines))} valeur={categorie} onChange={setCategorie} />
      <Erreur>{erreur ?? erreurRetrait}</Erreur>
      <div className="modale__actions">
        <Btn onClick={onFermer}>Retour</Btn>
        <Btn variante="primaire" disabled={occupe} onClick={enregistrer}>Enregistrer</Btn>
      </div>
      <Btn variante="danger" onClick={() => retirer(record.idee ? cacherIdee(app.groupe.id, record) : modifierDiscipline(record.id, { archivee: true }))}>Retirer du mur</Btn>
      <p className="discret petit">Rien n’est effacé : tu peux le remettre depuis la page « Catégories » des records.</p>
    </Modal>
  )
}
