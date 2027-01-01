import { useState } from 'react'
import { passerQuestions, terminerConcours } from '../noyau/base-concours.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, ConfirmDialog, Erreur } from '../ui/atomes.jsx'
import { titreQuestion } from './calcul.js'
import { Corriger } from './Corriger.jsx'
import { ModaleQuestion } from './ModaleQuestion.jsx'
import { ModaleQuestions } from './ModaleQuestions.jsx'

const ETATS = { cachee: 'Pas encore ouverte', ouverte: 'Ouverte', fermee: 'Fermée, à corriger', revelee: 'Révélée' }
const TOUTES = [['cachee', 'ouverte', 'Tout ouvrir d’un coup'], ['ouverte', 'fermee', 'Tout fermer'], ['fermee', 'revelee', 'Tout révéler']]

/** Animer : ouvrir une question, lire les réponses, donner les points, révéler. */
export function VueAnimateur({ concours: c, app, relire, nomDe, joueurDuCamp }) {
  const [ajout, setAjout] = useState(false)
  const [regler, setRegler] = useState(null)
  const [depliee, setDepliee] = useState(null) // { id } : celle que l'animateur a touchée ; null : celle en cours
  const [finir, setFinir] = useState(false)
  const action = useAction(relire)
  const { agir, occupe, erreur } = action
  const { agir: terminer, erreur: erreurFin, occupe: enFin } = useAction(() => { relire(); app.recharger() })
  const qs = c.questions
  const courante = qs.find((q) => ['ouverte', 'fermee'].includes(q.etat)) ?? qs.find((q) => q.etat === 'cachee')
  const ouverte = depliee ? depliee.id : courante?.id
  const passer = (ids, etat) => { setDepliee(null); agir(passerQuestions(c.id, ids, etat)) }
  const aCorriger = (q) => q.reponses.filter((r) => r.texte && r.points === null).length
  const reste = qs.filter((q) => q.etat !== 'revelee').length

  function gestes(q) {
    if (q.etat === 'cachee') return <Btn variante="primaire" disabled={occupe} onClick={() => passer([q.id], 'ouverte')}>{c.ecrit ? 'Ouvrir aux réponses' : 'C’est parti'}</Btn>
    if (q.etat === 'ouverte' && c.ecrit) return <Btn variante="primaire" disabled={occupe} onClick={() => passer([q.id], 'fermee')}>Fermer les réponses</Btn>
    if (q.etat === 'revelee') return null
    return (
      <>
        <Btn variante="primaire" disabled={occupe} onClick={() => passer([q.id], 'revelee')}>Révéler{aCorriger(q) > 0 ? ` (${aCorriger(q)} sans points)` : ''}</Btn>
        {c.ecrit && <Btn disabled={occupe} onClick={() => passer([q.id], 'ouverte')}>Rouvrir</Btn>}
      </>
    )
  }

  return (
    <>
      {qs.length === 0 && <p className="discret">Écris ou colle ta liste. Personne d’autre ne la voit avant que tu l’ouvres.</p>}
      <ol className="epreuves">
        {qs.map((q, i) => (
          <li key={q.id} className={`epreuve${q.etat === 'ouverte' || q.etat === 'fermee' ? ' epreuve--encours' : ''}`}>
            <button type="button" className="question__titre" aria-expanded={q.id === ouverte} onClick={() => setDepliee({ id: q.id === ouverte ? null : q.id })}>
              <b>{titreQuestion(q, i)}</b>
              <span className="discret">{ETATS[q.etat]}{c.ecrit && q.etat !== 'cachee' && `, ${q.recus.length} sur ${c.camps.length} ont répondu`}{q.reponse && `. Réponse : ${q.reponse}`}</span>
            </button>
            {q.id === ouverte && (
              <>
                {q.etat !== 'cachee' && <Corriger concours={c} question={q} nomDe={nomDe} joueurDuCamp={joueurDuCamp} action={action} />}
                <div className="rangee">{gestes(q)}<Btn aria-label={`Modifier : ${titreQuestion(q, i)}`} onClick={() => setRegler(q.id)}>Modifier</Btn></div>
              </>
            )}
          </li>
        ))}
      </ol>
      <Erreur>{erreur ?? erreurFin}</Erreur>
      <Btn variante={qs.length ? 'secondaire' : 'primaire'} onClick={() => setAjout(true)}>Ajouter des questions</Btn>
      {c.ecrit && TOUTES.map(([de, vers, mot]) => {
        const ids = qs.filter((q) => q.etat === de).map((q) => q.id)
        return ids.length > 1 && <Btn key={vers} disabled={occupe} onClick={() => passer(ids, vers)}>{mot} ({ids.length})</Btn>
      })}
      {c.statut === 'en_cours' && <Btn variante={reste ? 'secondaire' : 'primaire'} disabled={enFin} onClick={() => setFinir(true)}>C’est fini, place au podium</Btn>}
      {ajout && <ModaleQuestions concours={c} onFermer={() => setAjout(false)} onFini={() => { setAjout(false); relire() }} />}
      {regler && qs.some((q) => q.id === regler) && <ModaleQuestion key={regler} concours={c} question={qs.find((q) => q.id === regler)} onFermer={() => setRegler(null)} relire={relire} />}
      <ConfirmDialog ouvert={finir} titre="On annonce le podium ?" texte={`${reste ? `Il reste ${reste} question${reste > 1 ? 's' : ''} à révéler : ce qui n’a pas de points vaut zéro. ` : ''}Après, plus rien ne change.`} libelleConfirmer="C’est fini" onAnnuler={() => setFinir(false)} onConfirmer={() => { setFinir(false); terminer(terminerConcours(c.id)) }} />
    </>
  )
}
