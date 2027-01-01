import { useState } from 'react'
import { annoncerRecord } from '../noyau/base-ambiance.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Erreur, Modal } from '../ui/atomes.jsx'
import { DUREES } from './annonces.js'
import { afficherValeur } from './valeurs.js'

/** « Je vais le battre » : on choisit sa date, tout le groupe est prévenu. */
export function ModaleAnnoncer({ record, actuel, app, onFermer }) {
  const [jours, setJours] = useState(DUREES[1].id)
  const { agir, erreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  return (
    <Modal ouvert titre="Tu te donnes combien de temps ?" onFermer={onFermer}
      actions={<><Btn onClick={onFermer}>Retour</Btn><Btn variante="primaire" disabled={occupe} onClick={() => agir(annoncerRecord(record.id, jours))}>Je l’annonce</Btn></>}>
      <p>{record.nom} : il faut faire mieux que <b>{afficherValeur(actuel.valeur, record)}</b>.</p>
      <Choix libelle="Durée" options={DUREES} valeur={jours} onChange={setJours} />
      <p className="discret">Toute la bande le saura. Et elle s’en souviendra.</p>
      <Erreur>{erreur}</Erreur>
    </Modal>
  )
}
