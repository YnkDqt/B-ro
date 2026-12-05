import { useState } from 'react'
import { lancerDefi } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { ChoixEcheance } from '../paris/ChoixEcheance.jsx'
import { echeance } from '../paris/regles.js'
import { aideSaisie, lireValeur } from '../records/valeurs.js'
import { Btn, Field, Modal } from '../ui/atomes.jsx'

export function ModaleNouveauDefi({ ouvert, groupe, monJoueurId, onFermer, onCree }) {
  const disciplines = groupe.disciplines.filter((d) => !d.archivee)
  const adversaires = groupe.joueurs.filter((j) => j.actif && j.user_id && j.id !== monJoueurId)
  const [disciplineId, setDisciplineId] = useState(disciplines[0]?.id ?? '')
  const [cibleId, setCibleId] = useState('')
  const [texte, setTexte] = useState('')
  const [delai, setDelai] = useState('semaine')
  const [message, setMessage] = useState('')
  const [gage, setGage] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const unite = disciplines.find((d) => d.id === disciplineId)?.unite

  function fermer() {
    setCibleId(''); setTexte(''); setDelai('semaine'); setMessage(''); setGage(''); setErreur(null)
    onFermer()
  }
  async function lancer() {
    if (!cibleId) return setErreur('Choisis qui tu défies.')
    const valeur = unite && texte.trim() ? lireValeur(texte, unite) : null
    if (unite && texte.trim() && valeur === null) return setErreur('Valeur illisible.')
    setOccupe(true)
    const { erreur: err } = await lancerDefi(groupe.id, {
      disciplineId, cibleId, limite: echeance(delai).toISOString(), valeur, message: message.trim(), gage: gage.trim(),
    })
    setOccupe(false)
    if (err) return setErreur(messageErreur(err))
    fermer()
    onCree()
  }

  return (
    <Modal ouvert={ouvert} titre="Défier quelqu’un" onFermer={fermer}
      actions={<><Btn onClick={fermer}>Annuler</Btn><Btn variante="primaire" disabled={occupe || adversaires.length === 0} onClick={lancer}>Lancer le défi</Btn></>}>
      <div className="pile">
        {adversaires.length === 0 && <p className="discret">Invite d’abord quelqu’un dans le groupe.</p>}
        <label className="champ">
          <span>Qui ?</span>
          <select className="select" value={cibleId} onChange={(e) => setCibleId(e.target.value)}>
            <option value="">Choisir…</option>
            {adversaires.map((j) => <option key={j.id} value={j.id}>{j.nom}</option>)}
          </select>
        </label>
        <label className="champ">
          <span>Discipline</span>
          <select className="select" value={disciplineId} onChange={(e) => { setDisciplineId(e.target.value); setTexte('') }}>
            {disciplines.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
          </select>
        </label>
        {unite ? (
          <Field libelle={unite === 'temps' ? 'Temps à battre' : 'Score à battre'} inputMode={unite === 'temps' ? 'text' : 'numeric'}
            aide={`Vide : ton meilleur résultat confirmé. ${aideSaisie(unite)}`} value={texte} onChange={(e) => setTexte(e.target.value)} />
        ) : (
          <p className="discret">Le premier match confirmé entre vous avant l’échéance décide.</p>
        )}
        <ChoixEcheance libelle="Échéance" valeur={delai} onChange={setDelai} />
        <Field libelle="Message (facultatif)" maxLength={140} placeholder="Chiche ?" value={message} onChange={(e) => setMessage(e.target.value)} />
        <Field libelle="Gage pour le perdant (facultatif)" maxLength={140} placeholder="La vaisselle" value={gage} onChange={(e) => setGage(e.target.value)} />
        {erreur && <p className="ko" role="alert">{erreur}</p>}
      </div>
    </Modal>
  )
}
