import { useState } from 'react'
import { repondre } from '../noyau/base-concours.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Erreur, Field, Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { titreQuestion } from './calcul.js'

const ORDRE = ['ouverte', 'fermee', 'revelee']

/** Répondre, et voir ce qui est révélé (la dernière d'abord ; dans l'ordre une fois fini). On écrit pour son camp, ou pour quelqu'un qui n'a pas de compte. */
export function VueJoueur({ concours: c, relire, nomDe, joueurDuCamp }) {
  const miens = [...c.camps.filter((k) => k.a_moi), ...c.camps.filter((k) => !k.a_moi && k.sans_compte)]
  const [choisi, setChoisi] = useState(null)
  const camp = miens.find((k) => k.id === choisi) ?? miens[0]
  const vues = c.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.etat !== 'cachee').sort((a, b) => ORDRE.indexOf(a.q.etat) - ORDRE.indexOf(b.q.etat) || (a.q.etat === 'revelee' && c.statut !== 'fini' ? b.i - a.i : a.i - b.i))
  const cachees = c.questions.length - vues.length
  const enJeu = c.statut !== 'fini' && c.ecrit

  return (
    <>
      {enJeu && miens.length > 1 && <Question titre="Tu réponds pour"><Choix libelle="Tu réponds pour" options={miens.map((k) => ({ id: k.id, nom: nomDe(k) }))} valeur={camp.id} onChange={setChoisi} /></Question>}
      {c.statut !== 'fini' && !vues.some(({ q }) => q.etat === 'ouverte') && <p className="fort">{cachees ? 'La suite arrive. Garde l’œil ouvert.' : 'Plus de question. Le podium arrive.'}</p>}
      <ol className="epreuves">
        {vues.map(({ q, i }) => {
          const mienne = camp && q.reponses.find((r) => r.camp === camp.id)
          return (
            <li key={q.id} className={`epreuve${q.etat === 'ouverte' ? ' epreuve--encours' : ''}`}>
              <div className="epreuve__haut"><b>{titreQuestion(q, i)}</b><span className="discret">{q.points} point{q.points > 1 ? 's' : ''}</span></div>
              {q.etat === 'ouverte' && c.ecrit && camp && <Repondre key={camp.id} question={q} camp={camp} nom={camp.a_moi ? null : nomDe(camp)} deja={mienne?.texte ?? ''} relire={relire} />}
              {q.etat === 'ouverte' && c.ecrit && <span className="discret">{q.recus.length} sur {c.camps.length} ont répondu</span>}
              {q.etat === 'fermee' && <span className="discret">{mienne?.texte ? `Réponse envoyée : ${mienne.texte}. ` : ''}Ça corrige…</span>}
              {q.etat === 'revelee' && q.reponse && <span>C’était : <b>{q.reponse}</b></span>}
              {q.etat === 'revelee' && c.camps.map((k) => {
                const r = q.reponses.find((x) => x.camp === k.id)
                return (
                  <div key={k.id} className="reponse reponse--lue" style={styleJoueur(joueurDuCamp(k))}>
                    <span><b>{nomDe(k)}</b>{r?.texte && <span className="reponse__texte">{r.texte}</span>}</span><b>+{r?.points ?? 0}</b>
                  </div>
                )
              })}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function Repondre({ question, camp, nom, deja, relire }) {
  const [texte, setTexte] = useState(deja)
  const { agir, erreur, occupe } = useAction(relire)
  const pareil = texte.trim() === deja
  return (
    <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); agir(repondre(question.id, camp.id, texte)) }}>
      <Field libelle={nom ? `La réponse de ${nom}` : 'Ta réponse'} maxLength={200} value={texte} autoComplete="off" enterKeyHint="send" onChange={(e) => setTexte(e.target.value)} />
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante={deja && pareil ? 'secondaire' : 'primaire'} disabled={occupe || pareil}>{!deja ? 'Envoyer' : pareil ? 'Envoyée' : 'Changer ma réponse'}</Btn>
    </form>
  )
}
