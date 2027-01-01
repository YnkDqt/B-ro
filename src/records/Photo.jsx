import { useEffect, useState } from 'react'
import { adressePreuve } from '../noyau/base-records.js'

/** Une photo du bucket privé, affichée par une adresse temporaire. */
export function Photo({ chemin, texte }) {
  const [lu, setLu] = useState(null)
  useEffect(() => {
    let actif = true
    adressePreuve(chemin).then((r) => { if (actif) setLu({ ...r, chemin }) })
    return () => { actif = false }
  }, [chemin])
  const ici = lu?.chemin === chemin ? lu : null
  if (ici?.erreur) return <span className="ko">Photo introuvable.</span>
  return ici ? <img src={ici.url} alt={texte} className="preuve" /> : <span className="discret">Chargement…</span>
}
