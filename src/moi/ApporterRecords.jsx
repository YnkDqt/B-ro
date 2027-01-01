import { useState } from 'react'
import { dateCourte } from '../noyau/temps.js'
import { noterMarque } from '../records/noter.js'
import { Valeur } from '../records/Valeur.jsx'
import { detailTrail } from '../records/valeurs.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'

/** Choisir lesquelles de mes marques ce groupe verra. toutes : aApporter(). */
export function ApporterRecords({ app, liste: toutes, onFermer }) {
  const { groupe, moi, userId, recharger } = app
  const [faits, setFaits] = useState([]) // déjà notées, si l'envoi s'est arrêté en route
  const [exclus, setExclus] = useState([])
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState(null)
  const liste = toutes.filter((p) => !faits.includes(p.cle))
  const choisis = liste.filter((p) => !exclus.includes(p.cle))
  const autres = groupe.joueurs.some((j) => j.actif && j.user_id && j.user_id !== userId)
  const basculer = (cle) => setExclus((x) => (x.includes(cle) ? x.filter((c) => c !== cle) : [...x, cle]))

  function fermer() {
    if (occupe) return
    if (faits.length) recharger()
    onFermer()
  }

  async function envoyer() {
    setOccupe(true)
    setErreur(null)
    for (const p of choisis) {
      const { message } = await noterMarque({ groupeId: groupe.id, record: p.cible, joueurId: moi.id, marque: p.meilleure, quand: p.meilleure.realise_le, photo: p.photo && { chemin: p.photo } })
      if (message) {
        setOccupe(false)
        return setErreur(`${p.record.nom} : ${message}`)
      }
      setFaits((x) => [...x, p.cle])
    }
    recharger()
    onFermer()
  }

  return (
    <Modal ouvert titre={`Apporter dans ${groupe.nom}`} onFermer={fermer}
      actions={(
        <>
          <Btn disabled={occupe} onClick={fermer}>Retour</Btn>
          <Btn variante="primaire" disabled={occupe || !choisis.length} onClick={envoyer}>{occupe ? 'Envoi…' : `Apporter (${choisis.length})`}</Btn>
        </>
      )}>
      <p className="discret">Touche un record pour ne pas l’apporter. {groupe.nom} verra la marque, sa date et ta photo.{autres && ' Pour prendre le record du groupe, un pote devra confirmer.'}</p>
      <div className="pile">
        {liste.map((p) => (
          <button key={p.cle} type="button" className="option-pari" aria-pressed={!exclus.includes(p.cle)} disabled={occupe} onClick={() => basculer(p.cle)}>
            <span className="ligne__libelle">{p.record.nom}<small>{detailTrail(p.meilleure) && `${detailTrail(p.meilleure)}, `}{dateCourte(p.meilleure.realise_le)}, {p.photo ? 'avec ta photo' : 'sans photo : à ajouter pour tenir le record'}</small></span>
            <Valeur valeur={p.meilleure.valeur} record={p.record} />
          </button>
        ))}
      </div>
      <Erreur>{erreur}</Erreur>
    </Modal>
  )
}
