import { useState } from 'react'
import { styleJoueur } from '../ui/couleurs.js'
import { CarteAnnuel } from './CarteAnnuel.jsx'
import { DetailAnnuel } from './DetailAnnuel.jsx'

/** Mes objectifs, à toucher pour avancer, partager ou abandonner. */
export function MesAnnuels({ app, liste }) {
  const [ouvert, setOuvert] = useState(null)
  const objectif = liste.find((o) => o.id === ouvert)
  if (liste.length === 0) return null
  return (
    <div className="pile" style={styleJoueur(app.moi)}>
      {liste.map((o) => <CarteAnnuel key={o.id} objectif={o} onOuvrir={() => setOuvert(o.id)} />)}
      {objectif && <DetailAnnuel objectif={objectif} app={app} onFermer={() => setOuvert(null)} />}
    </div>
  )
}
