import { Choix, Question } from '../ui/atomes.jsx'

const VALEURS = [1, 2, 3, 4, 5, 10, 20]

/** Combien rapporte une question. */
export function ChoixPoints({ valeur, ecrit, onChange }) {
  return (
    <Question titre={ecrit ? 'Points pour une bonne réponse' : 'Points au maximum'}>
      <Choix libelle="Points" options={VALEURS.map((n) => ({ id: n, nom: String(n) }))} valeur={valeur} onChange={onChange} />
      {ecrit && valeur > 1 && <p className="discret">« Presque » rapporte la moitié.</p>}
    </Question>
  )
}
