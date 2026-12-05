import { useState } from 'react'
import { choisirGroupeCourant, quitterGroupe, renommerGroupe } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, ConfirmDialog, Field, Modal, PageTitle, Tuile } from '../ui/atomes.jsx'
import { CarteDisciplines } from './CarteDisciplines.jsx'
import { CarteInviter } from './CarteInviter.jsx'
import { CarteMembres } from './CarteMembres.jsx'
import { ModaleCreerGroupe, ModaleRejoindre } from './ModalesGroupe.jsx'

export function PageGroupe({ groupe, groupes, userId, onChange, onProfil }) {
  const [modale, setModale] = useState(null)
  const [nom, setNom] = useState(groupe.nom)
  const [erreur, setErreur] = useState(null)
  const proprio = groupe.role === 'proprietaire'
  const fermer = () => { setModale(null); setErreur(null) }
  const fini = () => { fermer(); onChange() }

  async function changer(id) {
    const { erreur: err } = await choisirGroupeCourant(userId, id)
    if (err) return setErreur(messageErreur(err))
    onProfil({ groupe_courant: id })
  }

  async function renommer(e) {
    e.preventDefault()
    const { erreur: err } = await renommerGroupe(groupe.id, nom.trim())
    if (err) return setErreur(messageErreur(err))
    fini()
  }

  async function quitter() {
    const { erreur: err } = await quitterGroupe(groupe.id)
    if (err) { setModale(null); return setErreur(messageErreur(err)) }
    onProfil({ groupe_courant: null })
    fini()
  }

  return (
    <div className="pile">
      <PageTitle action={proprio && <Btn onClick={() => { setNom(groupe.nom); setModale('renommer') }}>Renommer</Btn>}>{groupe.nom}</PageTitle>
      {erreur && !modale && <p className="ko">{erreur}</p>}
      <Card titre="Mes groupes">
        <div className="grille-tuiles">
          {groupes.map((g) => (
            <Tuile key={g.id} titre={g.nom} detail={g.role === 'proprietaire' ? 'Propriétaire' : 'Membre'}
              actif={g.id === groupe.id} onClick={() => changer(g.id)} />
          ))}
        </div>
        <div className="rangee">
          <Btn onClick={() => setModale('creer')}>Créer un groupe</Btn>
          <Btn onClick={() => setModale('rejoindre')}>J’ai un code</Btn>
        </div>
      </Card>
      <CarteInviter groupe={groupe} />
      <CarteMembres groupe={groupe} userId={userId} onChange={onChange} />
      <CarteDisciplines groupe={groupe} onChange={onChange} />
      {!proprio && <Btn variante="danger" onClick={() => setModale('quitter')}>Quitter ce groupe</Btn>}

      <ModaleCreerGroupe ouvert={modale === 'creer'} onFermer={fermer} onFini={(id) => { onProfil({ groupe_courant: id }); fini() }} />
      <ModaleRejoindre ouvert={modale === 'rejoindre'} onFermer={fermer} onFini={(id) => { onProfil({ groupe_courant: id }); fini() }} />
      <Modal ouvert={modale === 'renommer'} titre="Renommer le groupe" onFermer={fermer}>
        <form onSubmit={renommer} className="pile" noValidate>
          <Field libelle="Nom du groupe" value={nom} onChange={(e) => setNom(e.target.value)} erreur={erreur} />
          <div className="modale__actions">
            <Btn onClick={fermer}>Annuler</Btn>
            <Btn type="submit" variante="primaire">Enregistrer</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={modale === 'quitter'} titre="Quitter ce groupe ?" danger libelleConfirmer="Quitter"
        texte="Tu ne verras plus rien du groupe. Tes résultats restent dans son historique. Un lien d’invitation ne suffira plus pour revenir."
        onConfirmer={quitter} onAnnuler={fermer} />
    </div>
  )
}
