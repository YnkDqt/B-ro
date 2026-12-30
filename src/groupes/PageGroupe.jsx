import { useState } from 'react'
import { choisirGroupeCourant, quitterGroupe, renommerGroupe } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Card, Choix, ConfirmDialog, Erreur, Field, Modal, PageTitle } from '../ui/atomes.jsx'
import { CarteDisciplines } from './CarteDisciplines.jsx'
import { CarteMembres } from './CarteMembres.jsx'
import { ModaleCreerGroupe, ModaleRejoindre } from './ModalesGroupe.jsx'

/** Réglages du groupe, et passage d'un groupe à l'autre. */
export function PageGroupe({ app }) {
  const { groupe, groupes, userId, recharger, majProfil, allerA } = app
  const [modale, setModale] = useState(null)
  const [nom, setNom] = useState(groupe.nom)
  const fermer = () => setModale(null)
  const { agir, erreur, occupe } = useAction(() => { fermer(); recharger() })
  const proprio = groupe.role === 'proprietaire'
  const entrer = (id) => { majProfil({ groupe_courant: id }); recharger(); allerA('accueil') }
  const { agir: changer, erreur: erreurChange } = useAction(recharger)

  return (
    <div className="page">
      <PageTitle>{groupe.nom}</PageTitle>
      <Erreur>{!modale && (erreur ?? erreurChange)}</Erreur>
      <Card titre="Mes groupes">
        <Choix libelle="Groupe" options={groupes} valeur={groupe.id}
          onChange={(id) => changer(choisirGroupeCourant(userId, id).then((r) => { if (!r.erreur) majProfil({ groupe_courant: id }); return r }))} />
        <div className="rangee">
          <Btn variante="lien" onClick={() => setModale('creer')}>Créer un groupe</Btn>
          <Btn variante="lien" onClick={() => setModale('rejoindre')}>J’ai un code</Btn>
          {proprio && <Btn variante="lien" onClick={() => setModale('renommer')}>Renommer celui-ci</Btn>}
        </div>
      </Card>
      <CarteMembres groupe={groupe} userId={userId} onChange={recharger} />
      <CarteDisciplines groupe={groupe} onChange={recharger} />
      {!proprio && <Btn variante="danger" onClick={() => setModale('quitter')}>Quitter ce groupe</Btn>}

      <ModaleCreerGroupe ouvert={modale === 'creer'} onFermer={fermer} onFini={entrer} />
      <ModaleRejoindre ouvert={modale === 'rejoindre'} onFermer={fermer} onFini={entrer} />
      <Modal ouvert={modale === 'renommer'} titre="Renommer le groupe" onFermer={fermer}>
        <form onSubmit={(e) => { e.preventDefault(); agir(renommerGroupe(groupe.id, nom.trim())) }} className="pile" noValidate>
          <Field libelle="Nom du groupe" maxLength={40} value={nom} onChange={(e) => setNom(e.target.value)} erreur={erreur} />
          <div className="modale__actions">
            <Btn onClick={fermer}>Retour</Btn>
            <Btn type="submit" variante="primaire" disabled={occupe}>Enregistrer</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={modale === 'quitter'} titre="Quitter ce groupe ?" libelleConfirmer="Quitter"
        texte="Tu ne verras plus rien du groupe. Tes matchs restent dans son historique. Un lien d’invitation ne suffira plus pour revenir."
        onConfirmer={() => agir(quitterGroupe(groupe.id).then((r) => { if (!r.erreur) majProfil({ groupe_courant: null }); return r }))} onAnnuler={fermer} />
    </div>
  )
}
