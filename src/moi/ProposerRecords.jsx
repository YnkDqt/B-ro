import { useState } from 'react'
import { enumerer } from '../groupes/joueurs.js'
import { Btn, Card } from '../ui/atomes.jsx'
import { ApporterRecords } from './ApporterRecords.jsx'
import { aApporter } from './bilan.js'
import { useMoi } from './useMoi.js'

/** Accueil d'un groupe que je viens de rejoindre : mes records d'ailleurs peuvent y entrer d'un geste. */
export function ProposerRecords({ app }) {
  const { groupe } = app
  const { persos } = useMoi(app)
  const [ouvert, setOuvert] = useState(false)
  const liste = aApporter(persos, groupe)
  if (!liste.length) return null
  return (
    <div className="accueil__section">
      <Card titre="Tu n’arrives pas les mains vides.">
        <p className="discret">{enumerer(liste.slice(0, 3).map((p) => p.record.nom))}{liste.length > 3 && '…'} : {liste.length > 1 ? 'tes records peuvent' : 'ton record peut'} compter ici aussi.</p>
        <Btn variante="primaire" onClick={() => setOuvert(true)}>{liste.length > 1 ? 'Apporter mes records' : 'Apporter mon record'}</Btn>
      </Card>
      {ouvert && <ApporterRecords app={app} liste={liste} onFermer={() => setOuvert(false)} />}
    </div>
  )
}
