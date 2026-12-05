import { useState } from 'react'
import { creerPari } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Field, Modal } from '../ui/atomes.jsx'
import { ChoixEcheance } from './ChoixEcheance.jsx'
import { echeance, nettoyerOptions } from './regles.js'

export function ModaleNouveauPari({ ouvert, groupe, onFermer, onCree }) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [delai, setDelai] = useState('semaine')
  const [gage, setGage] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  function fermer() {
    setQuestion(''); setOptions(['', '']); setDelai('semaine'); setGage(''); setErreur(null)
    onFermer()
  }
  async function creer() {
    const propres = nettoyerOptions(options)
    if (question.trim().length < 3) return setErreur('Écris la question.')
    if (propres.length < 2) return setErreur('Il faut au moins 2 réponses différentes.')
    setOccupe(true)
    const { erreur: err } = await creerPari(groupe.id, question.trim(), propres, echeance(delai).toISOString(), gage.trim())
    setOccupe(false)
    if (err) return setErreur(messageErreur(err))
    fermer()
    onCree()
  }

  return (
    <Modal ouvert={ouvert} titre="Nouveau pari" onFermer={fermer}
      actions={<><Btn onClick={fermer}>Annuler</Btn><Btn variante="primaire" disabled={occupe} onClick={creer}>Lancer le pari</Btn></>}>
      <div className="pile">
        <Field libelle="Question" maxLength={140} placeholder="Qui gagne le tournoi de samedi ?" value={question} onChange={(e) => setQuestion(e.target.value)} />
        {options.map((o, i) => (
          <Field key={i} libelle={`Réponse ${i + 1}`} maxLength={40} value={o}
            onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
        ))}
        {options.length < 6 && <Btn onClick={() => setOptions([...options, ''])}>Ajouter une réponse</Btn>}
        <ChoixEcheance libelle="Paris fermés" valeur={delai} onChange={setDelai} />
        <Field libelle="Gage pour les perdants (facultatif)" maxLength={140} placeholder="Payer les croissants" value={gage} onChange={(e) => setGage(e.target.value)} />
        {erreur && <p className="ko" role="alert">{erreur}</p>}
      </div>
    </Modal>
  )
}
