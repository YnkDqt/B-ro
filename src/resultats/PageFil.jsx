import { useState } from 'react'
import { ColonneFil } from '../classements/ColonneFil.jsx'
import { annulerResultat, confirmerResultat, contesterResultat, corrigerResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, ConfirmDialog, Empty, Field, Modal, PageTitle } from '../ui/atomes.jsx'
import { CarteResultat } from './CarteResultat.jsx'
import { droitsSur, equipesDe } from './regles.js'
import { Saisie } from './Saisie.jsx'

export function PageFil({ groupe, userId, donnees, allerA }) {
  const { pret, resultats, variations, elo, saison, recharger } = donnees
  const [action, setAction] = useState(null) // { type, resultat }
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState(null)

  const aConfirmer = resultats.filter((r) => droitsSur(r, groupe.joueurs, userId).peutConfirmer)
  const autres = resultats.filter((r) => !aConfirmer.includes(r))
  const fermer = () => { setAction(null); setMotif('') }

  async function executer(appel) {
    const { erreur: err } = await appel
    fermer()
    setErreur(messageErreur(err))
    recharger()
    return err ? messageErreur(err) : null
  }

  async function surAction(type, resultat) {
    if (type === 'confirmer') return executer(confirmerResultat(resultat.id))
    setErreur(null)
    setAction({ type, resultat })
  }

  const initialCorrection = (r) => {
    const camps = [...r.camps].sort((a, b) => a.numero - b.numero)
    const egalite = camps.every((c) => c.rang === camps[0].rang)
    return { disciplineId: r.discipline_id, equipes: equipesDe(r), gagnant: egalite ? 'egalite' : camps.findIndex((c) => c.rang === 1), scores: camps.map((c) => c.score) }
  }

  return (
    <div className="fil">
      <div className="pile fil__principal">
        <PageTitle>Fil</PageTitle>
        {erreur && <p className="ko" role="alert">{erreur}</p>}
        {!pret && <p className="discret">Chargement…</p>}
        {pret && resultats.length === 0 && (
          <Empty titre="Rien pour l’instant" texte="Le premier résultat saisi apparaîtra ici."
            action={<Btn variante="primaire" onClick={() => allerA('ajouter')}>Ajouter un résultat</Btn>} />
        )}
        {[...aConfirmer, ...autres].map((r) => (
          <CarteResultat key={r.id} resultat={r} groupe={groupe} userId={userId} variations={variations} onAction={surAction} />
        ))}
      </div>
      <ColonneFil groupe={groupe} elo={elo} saison={saison} resultats={resultats} />

      <Modal ouvert={action?.type === 'contester'} titre="Contester ce résultat" onFermer={fermer}>
        <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); executer(contesterResultat(action.resultat.id, motif)) }}>
          <Field libelle="Ce qui ne va pas (facultatif)" maxLength={200} value={motif} onChange={(e) => setMotif(e.target.value)} />
          <div className="modale__actions">
            <Btn onClick={fermer}>Retour</Btn>
            <Btn type="submit" variante="primaire">Contester</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={action?.type === 'annuler'} titre="Annuler ce résultat ?" danger libelleConfirmer="Annuler le résultat"
        texte="Il disparaît du Fil. Il reste tracé dans l’historique du groupe."
        onConfirmer={() => executer(annulerResultat(action.resultat.id))} onAnnuler={fermer} />
      <Modal ouvert={action?.type === 'corriger'} titre="Corriger le résultat" onFermer={fermer}>
        {action?.type === 'corriger' && (
          <>
            <p className="discret">Le résultat repasse en attente : l’autre équipe devra le confirmer à nouveau.</p>
            <Saisie groupe={groupe} userId={userId} resultats={resultats} elo={elo} initial={initialCorrection(action.resultat)}
              libelleBouton="Envoyer la correction"
              onValider={(_disciplineId, camps) => executer(corrigerResultat(action.resultat.id, camps))} />
          </>
        )}
      </Modal>
    </div>
  )
}
