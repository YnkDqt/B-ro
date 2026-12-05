import { useState } from 'react'
import { ajouterPreuve, effacerFichierPreuve, retirerPreuve } from '../noyau/base-records.js'
import { messageErreur } from '../noyau/erreurs.js'
import { ilYA } from '../noyau/temps.js'
import { Btn } from '../ui/atomes.jsx'
import { ChoixPhoto } from './ChoixPhoto.jsx'
import { envoyerPhoto } from './envoiPreuve.js'
import { droitsSurPerf, recordPrecedent } from './regles.js'
import { afficherValeur } from './valeurs.js'

export function CartePerformance({ perf, groupe, userId, historique, onAction, onVoirPreuve, onChange }) {
  const [photo, setPhoto] = useState(null)
  const [ajout, setAjout] = useState(false)
  const [erreur, setErreur] = useState(null)
  const discipline = groupe.disciplines.find((d) => d.id === perf.discipline_id)
  const unite = discipline?.unite
  const nom = groupe.joueurs.find((j) => j.id === perf.joueur_id)?.nom ?? '?'
  const nomUser = (uid) => (uid === userId ? 'toi' : groupe.joueurs.find((j) => j.user_id === uid)?.nom ?? 'quelqu’un')
  const droits = droitsSurPerf(perf, groupe.joueurs, userId)
  const estRecord = historique.some((h) => h.id === perf.id)
  const ancien = estRecord ? recordPrecedent(perf.id, historique) : null
  const etiquette = droits.peutConfirmer ? 'À toi de confirmer' : estRecord ? 'Record battu' : perf.statut === 'conteste' ? 'Contesté' : perf.statut === 'en_attente' ? 'En attente' : discipline?.nom
  const ton = droits.peutConfirmer ? 'carte--accent' : estRecord ? 'carte--or' : perf.statut === 'conteste' ? 'carte--alerte' : ''

  async function envoyer() {
    const envoi = await envoyerPhoto(groupe.id, photo)
    if (envoi.message) return setErreur(envoi.message)
    const { erreur: err } = await ajouterPreuve(perf.id, envoi.chemin)
    if (err) { await effacerFichierPreuve(envoi.chemin); return setErreur(messageErreur(err)) }
    setAjout(false); setPhoto(null); setErreur(null)
    onChange()
  }

  async function retirer() {
    const { erreur: errFichier } = await effacerFichierPreuve(perf.preuve_chemin)
    if (errFichier) return setErreur('Suppression de la photo impossible.')
    const { erreur: err } = await retirerPreuve(perf.id)
    setErreur(messageErreur(err))
    onChange()
  }

  return (
    <section className={`carte ${ton}`}>
      <div className="carte__entete">
        <span className="carte__titre">{etiquette}</span>
        <span className="discret">{etiquette !== discipline?.nom ? `${discipline?.nom} · ` : ''}{ilYA(perf.realise_le)}</span>
      </div>
      <div className="perf">
        <div>
          <b>{nom}, {discipline?.nom}</b>
          {ancien && <div className="discret">Ancien : {ancien.nom}, <span className="chiffre">{afficherValeur(ancien.valeur, unite)}</span></div>}
        </div>
        <span className="valeur-perf">{afficherValeur(perf.valeur, unite)}</span>
      </div>
      <p className="discret">
        {perf.preuve_chemin ? 'Preuve jointe' : 'Sans preuve : ne compte pas comme record'}
        {perf.statut === 'confirme' && ` · confirmé par ${nomUser(perf.confirme_par)}`}
        {perf.statut === 'en_attente' && ` · saisi par ${nomUser(perf.saisi_par)}, un autre membre doit confirmer`}
        {perf.statut === 'conteste' && ` · contesté${perf.motif ? ` : « ${perf.motif} »` : ''}`}
      </p>
      {ajout && (
        <div className="pile">
          <ChoixPhoto fichier={photo} onChange={setPhoto} />
          <div className="rangee">
            <Btn onClick={() => { setAjout(false); setPhoto(null) }}>Annuler</Btn>
            <Btn variante="primaire" disabled={!photo} onClick={envoyer}>Envoyer la preuve</Btn>
          </div>
        </div>
      )}
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <div className="rangee">
        {droits.peutConfirmer && <Btn variante="primaire" className="rangee__plein" onClick={() => onAction('confirmer', perf)}>Confirmer</Btn>}
        {droits.peutConfirmer && <Btn className="rangee__plein" onClick={() => onAction('contester', perf)}>Contester</Btn>}
        {perf.preuve_chemin && <Btn onClick={() => onVoirPreuve(perf.preuve_chemin)}>Voir la preuve</Btn>}
        {droits.peutAjouterPreuve && !ajout && <Btn onClick={() => setAjout(true)}>Ajouter une preuve</Btn>}
        {droits.peutRetirerPreuve && <Btn onClick={retirer}>Retirer ma preuve</Btn>}
        {droits.peutAnnuler && <Btn variante="danger" onClick={() => onAction('annuler', perf)}>Annuler</Btn>}
      </div>
    </section>
  )
}
