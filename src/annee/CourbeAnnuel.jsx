import { useEffect, useState } from 'react'
import { chargerCourbe } from '../noyau/base-annee.js'
import { afficherValeur } from '../records/valeurs.js'
import { Courbe } from '../ui/Courbe.jsx'
import { courbeAnnuel } from './regles.js'

/** La progression d'un objectif face à sa cible, dès qu'il y a deux points à relier. */
export function CourbeAnnuel({ objectif: o, joueur }) {
  const [etapes, setEtapes] = useState([])
  useEffect(() => {
    let actif = true
    chargerCourbe(o.id).then((r) => { if (actif) setEtapes(r.etapes) })
    return () => { actif = false }
  }, [o.id, o.actuel])
  const courbe = courbeAnnuel(o, etapes)
  if (!courbe) return null
  return <Courbe series={[{ id: o.id, nom: joueur.nom, joueur, points: courbe.points }]} repere={courbe.repere} sens={o.sens} format={(v) => afficherValeur(v, o)} libelle={`Progression : ${o.nom}`} />
}
