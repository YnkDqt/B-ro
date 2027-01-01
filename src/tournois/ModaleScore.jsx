import { useState } from 'react'
import { noterMatchTournoi } from '../noyau/base-tournois.js'
import { useAction } from '../noyau/useAction.js'
import { construireCamps } from '../resultats/regles.js'
import { Btn, Choix, Erreur, Field, Modal, Question } from '../ui/atomes.jsx'

const chiffres = (t) => t.replace(/\D/g, '').slice(0, 5)
const EGALITE = 'egalite'

/** Noter le score d'un match du tournoi sans le compter dans l'app. noms : des deux camps. Pas d'égalité dans le tableau : il faut un vainqueur. */
export function ModaleScore({ app, tournoi, match, noms, onFermer }) {
  const { groupe, recharger } = app
  const [gagnant, setGagnant] = useState(null)
  const [scores, setScores] = useState(['', ''])
  const { agir, erreur, setErreur, occupe } = useAction(() => { onFermer(); recharger() })
  const options = [{ id: 0, nom: noms[0] }, { id: 1, nom: noms[1] }, ...(match.cle[0] === 'p' ? [{ id: EGALITE, nom: 'Égalité' }] : [])]

  function enregistrer() {
    const [a, b] = scores.map((x) => (x === '' ? null : Number(x)))
    if (gagnant === null) return setErreur('Indique qui a gagné.')
    if ((a === null) !== (b === null)) return setErreur('Écris les deux scores, ou aucun.')
    if (a !== null && (gagnant === EGALITE ? a !== b : [a, b][gagnant] < [a, b][1 - gagnant])) return setErreur('Le score ne va pas avec le vainqueur.')
    agir(noterMatchTournoi(groupe.id, tournoi, match.cle, construireCamps({ equipes: [match.a, match.b].map((i) => tournoi.camps[i]), gagnant, scores: [a, b] })))
  }
  return (
    <Modal ouvert titre={`${noms[0]} contre ${noms[1]}`} onFermer={onFermer}>
      <Question titre="Qui a gagné ?"><Choix libelle="Vainqueur" options={options} valeur={gagnant} onChange={(v) => { setErreur(null); setGagnant(v) }} /></Question>
      <div className="duo">
        {noms.map((nom, i) => <Field key={i} libelle={`Score, ${nom}`} inputMode="numeric" placeholder="facultatif" value={scores[i]} onChange={(e) => { setErreur(null); setScores(scores.map((x, k) => (k === i ? chiffres(e.target.value) : x))) }} />)}
      </div>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={enregistrer}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</Btn>
      <Btn onClick={onFermer}>Retour</Btn>
    </Modal>
  )
}
