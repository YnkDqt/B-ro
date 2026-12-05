import { useState } from 'react'
import { ColonneFil } from '../classements/ColonneFil.jsx'
import { annulerPerformance, confirmerPerformance, contesterPerformance } from '../noyau/base-records.js'
import { annulerResultat, confirmerResultat, contesterResultat, corrigerResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { CartePerformance } from '../records/CartePerformance.jsx'
import { droitsSurPerf } from '../records/regles.js'
import { VoirPreuve } from '../records/VoirPreuve.jsx'
import { Btn, ConfirmDialog, Empty, Field, Modal, PageTitle } from '../ui/atomes.jsx'
import { CarteResultat } from './CarteResultat.jsx'
import { placesDe } from './places.js'
import { droitsSur, equipesDe } from './regles.js'
import { Saisie } from './Saisie.jsx'
import { CarteSoiree } from './CarteSoiree.jsx'

const APPELS = {
  resultat: { confirmer: confirmerResultat, contester: contesterResultat, annuler: annulerResultat },
  perf: { confirmer: confirmerPerformance, contester: contesterPerformance, annuler: annulerPerformance },
}

export function PageFil({ groupe, userId, donnees, allerA }) {
  const { pret, resultats, variations, elo, saison, performances, historique, recharger } = donnees
  const [action, setAction] = useState(null) // { type, genre, element }
  const [motif, setMotif] = useState('')
  const [preuve, setPreuve] = useState(null)
  const [erreur, setErreur] = useState(null)

  const elements = [
    ...resultats.map((r) => ({ genre: 'resultat', id: r.id, date: r.joue_le, element: r, aMoi: droitsSur(r, groupe.joueurs, userId).peutConfirmer })),
    ...performances.map((p) => ({ genre: 'perf', id: p.id, date: p.saisi_le, element: p, aMoi: droitsSurPerf(p, groupe.joueurs, userId).peutConfirmer })),
  ].sort((a, b) => Number(b.aMoi) - Number(a.aMoi) || (a.date < b.date ? 1 : -1))
  const fermer = () => { setAction(null); setMotif('') }

  async function executer(appel) {
    const { erreur: err } = await appel
    fermer()
    setErreur(messageErreur(err))
    recharger()
    return err ? messageErreur(err) : null
  }

  function surAction(genre) {
    return (type, element) => {
      if (type === 'confirmer') return executer(APPELS[genre].confirmer(element.id))
      setErreur(null)
      setAction({ type, genre, element })
    }
  }

  const initialCorrection = (r) => {
    const camps = [...r.camps].sort((a, b) => a.numero - b.numero)
    if (camps.length > 2) return { disciplineId: r.discipline_id, places: placesDe(r) }
    const egalite = camps.every((c) => c.rang === camps[0].rang)
    return { disciplineId: r.discipline_id, equipes: equipesDe(r), gagnant: egalite ? 'egalite' : camps.findIndex((c) => c.rang === 1), scores: camps.map((c) => c.score) }
  }

  return (
    <div className="fil">
      <div className="pile fil__principal">
        <PageTitle>Fil</PageTitle>
        <CarteSoiree groupe={groupe} donnees={donnees} />
        {erreur && <p className="ko" role="alert">{erreur}</p>}
        {!pret && <p className="discret">Chargement…</p>}
        {pret && elements.length === 0 && (
          <Empty titre="Rien pour l’instant" texte="Le premier résultat saisi apparaîtra ici."
            action={<Btn variante="primaire" onClick={() => allerA('ajouter')}>Ajouter un résultat</Btn>} />
        )}
        {elements.map((x) => (x.genre === 'resultat' ? (
          <CarteResultat key={x.id} resultat={x.element} groupe={groupe} userId={userId} variations={variations} onAction={surAction('resultat')} />
        ) : (
          <CartePerformance key={x.id} perf={x.element} groupe={groupe} userId={userId} historique={historique}
            onAction={surAction('perf')} onVoirPreuve={setPreuve} onChange={recharger} />
        )))}
      </div>
      <ColonneFil groupe={groupe} elo={elo} saison={saison} resultats={resultats} />

      <Modal ouvert={action?.type === 'contester'} titre="Contester" onFermer={fermer}>
        <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); executer(APPELS[action.genre].contester(action.element.id, motif)) }}>
          <Field libelle="Ce qui ne va pas (facultatif)" maxLength={200} value={motif} onChange={(e) => setMotif(e.target.value)} />
          <div className="modale__actions">
            <Btn onClick={fermer}>Retour</Btn>
            <Btn type="submit" variante="primaire">Contester</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={action?.type === 'annuler'} titre="Annuler ?" danger libelleConfirmer="Annuler"
        texte="Il disparaît du Fil. Il reste tracé dans l’historique du groupe."
        onConfirmer={() => executer(APPELS[action.genre].annuler(action.element.id))} onAnnuler={fermer} />
      <Modal ouvert={action?.type === 'corriger'} titre="Corriger le résultat" onFermer={fermer}>
        {action?.type === 'corriger' && (
          <>
            <p className="discret">Le résultat repasse en attente : l’autre équipe devra le confirmer à nouveau.</p>
            <Saisie groupe={groupe} userId={userId} resultats={resultats} elo={elo} initial={initialCorrection(action.element)}
              libelleBouton="Envoyer la correction"
              onValider={(disciplineId, camps) => executer(corrigerResultat(action.element.id, camps, disciplineId))} />
          </>
        )}
      </Modal>
      <VoirPreuve chemin={preuve} onFermer={() => setPreuve(null)} />
    </div>
  )
}
