import { useState } from 'react'
import { effacerFichierPreuve, saisirPerformance } from '../noyau/base-records.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Field, Tuile } from '../ui/atomes.jsx'
import { ChoixPhoto } from './ChoixPhoto.jsx'
import { envoyerPhoto } from './envoiPreuve.js'
import { afficherValeur, aideSaisie, lireValeur } from './valeurs.js'

export function SaisiePerformance({ groupe, userId, onFini }) {
  const disciplines = groupe.disciplines.filter((d) => d.mode === 'performance' && !d.archivee)
  const joueurs = groupe.joueurs.filter((j) => j.actif)
  const [disciplineId, setDisciplineId] = useState(disciplines[0]?.id)
  const [joueurId, setJoueurId] = useState(groupe.joueurs.find((j) => j.user_id === userId)?.id ?? '')
  const [texte, setTexte] = useState('')
  const [photo, setPhoto] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const unite = disciplines.find((d) => d.id === disciplineId)?.unite
  const valeur = lireValeur(texte, unite)

  async function enregistrer() {
    if (!joueurId) return setErreur('Choisis le joueur.')
    if (valeur === null) return setErreur('Valeur illisible.')
    setOccupe(true)
    setErreur(null)
    let chemin = null
    if (photo) {
      const envoi = await envoyerPhoto(groupe.id, photo)
      if (envoi.message) { setOccupe(false); return setErreur(envoi.message) }
      chemin = envoi.chemin
    }
    const { erreur: err } = await saisirPerformance(groupe.id, disciplineId, joueurId, valeur, chemin)
    setOccupe(false)
    if (err) {
      if (chemin) await effacerFichierPreuve(chemin)
      return setErreur(messageErreur(err))
    }
    onFini()
  }

  if (disciplines.length === 0) {
    return <p className="discret">Aucune discipline à la performance. Ajoute-en une (5 km, flipper…) dans la page du groupe.</p>
  }

  return (
    <div className="pile saisie">
      <div className="choix" role="group" aria-label="Discipline">
        {disciplines.map((d) => <Tuile key={d.id} titre={d.nom} actif={d.id === disciplineId} onClick={() => { setDisciplineId(d.id); setTexte('') }} />)}
      </div>
      <label className="champ">
        <span>Joueur</span>
        <select className="select" value={joueurId} onChange={(e) => setJoueurId(e.target.value)}>
          <option value="">Choisir…</option>
          {joueurs.map((j) => <option key={j.id} value={j.id}>{j.nom}</option>)}
        </select>
      </label>
      <Field libelle={unite === 'temps' ? 'Temps' : 'Score'} inputMode={unite === 'temps' ? 'text' : 'numeric'} aide={aideSaisie(unite)}
        value={texte} onChange={(e) => setTexte(e.target.value)} />
      <ChoixPhoto fichier={photo} onChange={setPhoto} />
      <p className="discret">Un autre membre du groupe devra confirmer.</p>
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <Btn variante="primaire" plein className="btn--grand" disabled={occupe} onClick={enregistrer}>
        {occupe ? 'Envoi…' : `Enregistrer${valeur !== null ? ` ${afficherValeur(valeur, unite)}` : ''}`}
      </Btn>
    </div>
  )
}
