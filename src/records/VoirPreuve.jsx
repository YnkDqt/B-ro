import { useEffect, useState } from 'react'
import { adressePreuve } from '../noyau/base-records.js'
import { Btn, Modal } from '../ui/atomes.jsx'

/** Affiche une preuve par une adresse temporaire (le bucket est privé). */
export function VoirPreuve({ chemin, onFermer }) {
  const [url, setUrl] = useState(null)
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    if (!chemin) return
    let actif = true
    adressePreuve(chemin).then((r) => { if (actif) { setUrl(r.url); setErreur(Boolean(r.erreur)) } })
    return () => { actif = false; setUrl(null) }
  }, [chemin])
  return (
    <Modal ouvert={Boolean(chemin)} titre="Preuve" onFermer={onFermer} actions={<Btn onClick={onFermer}>Fermer</Btn>}>
      {erreur && <p className="ko">Preuve introuvable.</p>}
      {!url && !erreur && <p className="discret">Chargement…</p>}
      {url && <img src={url} alt="Preuve de la performance" className="preuve" />}
    </Modal>
  )
}
