import { noterReponses } from '../noyau/base-concours.js'
import { Btn, Choix, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { colle, donner, evidentes, notesPossibles } from './calcul.js'

/** Les réponses d'une question, vues par l'animateur : il donne les points, l'app propose les évidentes. */
export function Corriger({ concours, question: q, nomDe, joueurDuCamp, action }) {
  const { agir, erreur, occupe } = action
  const faciles = evidentes(q)
  const nb = Object.keys(faciles).length
  return (
    <div className="pile">
      {nb > 0 && <Btn disabled={occupe} onClick={() => agir(noterReponses(q.id, faciles))}>{nb > 1 ? `Valider les ${nb} bonnes réponses` : 'Valider la bonne réponse'}</Btn>}
      {concours.camps.map((c) => {
        const r = q.reponses.find((x) => x.camp === c.id)
        return (
          <div key={c.id} className="reponse" style={styleJoueur(joueurDuCamp(c))}>
            <span><b>{nomDe(c)}</b>{concours.ecrit && (r?.texte ? <span className={colle(r.texte, q.reponse) ? 'reponse__texte reponse__texte--juste' : 'reponse__texte'}>{r.texte}</span> : <span className="discret">Pas de réponse</span>)}</span>
            <Choix libelle={`Points : ${nomDe(c)}`} options={notesPossibles(q, concours.ecrit)} valeur={r?.points ?? null} onChange={(points) => agir(noterReponses(q.id, donner(q, c.id, points)))} />
          </div>
        )
      })}
      <Erreur>{erreur}</Erreur>
    </div>
  )
}
