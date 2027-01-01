import { useState } from 'react'
import { changerQuestion, deplacerQuestion, retirerQuestion } from '../noyau/base-concours.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Modal } from '../ui/atomes.jsx'
import { titreQuestion } from './calcul.js'
import { ChoixPoints } from './ChoixPoints.jsx'

/** Changer, déplacer ou enlever une question. */
export function ModaleQuestion({ concours, question: q, onFermer, relire }) {
  const [s, setS] = useState({ texte: q.texte ?? '', reponse: q.reponse ?? '', points: q.points })
  const { agir, erreur, occupe } = useAction(() => { onFermer(); relire() })
  const { agir: bouger, erreur: erreurOrdre, occupe: enMouvement } = useAction(relire)
  const place = concours.questions.findIndex((x) => x.id === q.id)
  return (
    <Modal ouvert titre={titreQuestion(q, place)} onFermer={onFermer}>
      <Field libelle="La question (facultatif)" maxLength={200} value={s.texte} onChange={(e) => setS({ ...s, texte: e.target.value })} />
      <Field libelle="La bonne réponse (facultatif)" maxLength={200} value={s.reponse} aide="Plusieurs possibles ? Sépare-les par une barre : menthe / chlorophylle." onChange={(e) => setS({ ...s, reponse: e.target.value })} />
      <ChoixPoints valeur={s.points} ecrit={concours.ecrit} onChange={(points) => setS({ ...s, points })} />
      <Erreur>{erreur ?? erreurOrdre}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={() => agir(changerQuestion(q.id, s))}>Enregistrer</Btn>
      <div className="duo">
        <Btn disabled={enMouvement || place === 0} onClick={() => bouger(deplacerQuestion(q.id, -1))}>Plus tôt</Btn>
        <Btn disabled={enMouvement || place === concours.questions.length - 1} onClick={() => bouger(deplacerQuestion(q.id, 1))}>Plus tard</Btn>
      </div>
      <Btn onClick={onFermer}>Retour</Btn>
      <Btn variante="danger" disabled={occupe} onClick={() => agir(retirerQuestion(q.id))}>Enlever cette question</Btn>
    </Modal>
  )
}
