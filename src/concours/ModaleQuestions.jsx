import { useId } from 'react'
import { ajouterQuestions } from '../noyau/base-concours.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Choix, Erreur, Modal, Question } from '../ui/atomes.jsx'
import { lireQuestions } from './calcul.js'
import { ChoixPoints } from './ChoixPoints.jsx'

const GENRES = [{ id: 'deviner', nom: 'Des choses à deviner' }, { id: 'questions', nom: 'Des questions' }, { id: 'numeros', nom: 'Juste des numéros' }]
const AIDES = {
  deviner: 'Une bonne réponse par ligne. Les joueurs voient seulement « N° 1 », « N° 2 »…',
  questions: 'Une question par ligne, avec sa réponse après le point d’interrogation ou un signe =.',
  numeros: 'Rien à écrire : tu sais déjà ce qu’il fallait trouver.',
}
const EXEMPLES = { deviner: 'Cannelle\nCumin\nFleur d’oranger', questions: 'Capitale de l’Australie ? Canberra\nQui chante Thriller ? Michael Jackson' }
const NOMBRES = [1, 3, 5, 10, 15, 20].map((n) => ({ id: n, nom: String(n) }))

/** Ajouter plusieurs questions d'un coup : on colle sa liste. */
export function ModaleQuestions({ concours, onFermer, onFini }) {
  const id = useId()
  const oublier = useOublier()
  const [genre, setGenre] = useSaisie('genre', concours.ecrit ? 'deviner' : 'numeros')
  const [texte, setTexte] = useSaisie('texte', '')
  const [nombre, setNombre] = useSaisie('nombre', 5)
  const [points, setPoints] = useSaisie('points', concours.ecrit ? 2 : 1)
  const { agir, erreur, occupe } = useAction(() => { oublier(); onFini() })
  const liste = genre === 'numeros' ? Array.from({ length: nombre }, () => ({})) : lireQuestions(texte, genre === 'deviner')
  return (
    <Modal ouvert titre="Ajouter des questions" onFermer={onFermer}>
      <Choix libelle="Genre de questions" options={GENRES} valeur={genre} onChange={setGenre} />
      {genre === 'numeros' ? (
        <Question titre="Combien ?"><Choix libelle="Nombre" options={NOMBRES} valeur={nombre} onChange={setNombre} /><p className="discret">{AIDES.numeros}</p></Question>
      ) : (
        <div className="champ">
          <label htmlFor={id}>Ta liste</label>
          <textarea id={id} rows={6} value={texte} placeholder={EXEMPLES[genre]} onChange={(e) => setTexte(e.target.value)} />
          <span className="champ__aide">{AIDES[genre]}</span>
        </div>
      )}
      <ChoixPoints valeur={points} ecrit={concours.ecrit} onChange={setPoints} />
      <Erreur>{erreur}</Erreur>
      <div className="modale__actions">
        <Btn onClick={onFermer}>Retour</Btn>
        <Btn variante="primaire" disabled={occupe || !liste.length} onClick={() => agir(ajouterQuestions(concours.id, liste.map((q) => ({ ...q, points }))))}>Ajouter{liste.length > 1 ? ` les ${liste.length}` : ''}</Btn>
      </div>
    </Modal>
  )
}
