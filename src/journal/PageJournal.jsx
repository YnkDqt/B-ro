import { useState } from 'react'
import { Btn, Choix, PageTitle } from '../ui/atomes.jsx'
import { evenements, FILTRES } from './evenements.js'
import { Fil } from './Fil.jsx'

const PAS = 20

/** Tout ce qui s'est passé dans le groupe. */
export function PageJournal({ app }) {
  const { groupe, moi, donnees } = app
  const [filtre, setFiltre] = useState('tout')
  const [nb, setNb] = useState(PAS)
  const tous = evenements({ groupe, donnees, moiId: moi.id })
  const presents = FILTRES.filter((f) => f.id === 'tout' || tous.some((e) => e.genre === f.id))
  const liste = tous.filter((e) => filtre === 'tout' || e.genre === filtre)
  return (
    <div className="page">
      <PageTitle>Le journal</PageTitle>
      {presents.length > 2 && <Choix libelle="Filtrer" options={presents} valeur={filtre} onChange={(f) => { setFiltre(f); setNb(PAS) }} />}
      <Fil liste={liste.slice(0, nb)} app={app} />
      {liste.length > nb && <Btn onClick={() => setNb(nb + PAS)}>Voir plus loin</Btn>}
    </div>
  )
}
