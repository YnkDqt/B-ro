import { CarteDefi } from '../defis/CarteDefi.jsx'
import { CarteDefiBande } from '../defis/CarteDefiBande.jsx'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { CarteGages } from './CarteGages.jsx'
import { CartePari } from './CartePari.jsx'
import { defisAMontrer, gagesDus } from './regles.js'

/** Tous les défis, paris et gages du groupe, finis compris. */
export function PageParis({ app }) {
  const { donnees, moi, allerA } = app
  const gages = gagesDus(donnees.gages, moi.id)
  const vide = donnees.defis.length + donnees.paris.length + gages.length === 0
  return (
    <div className="page">
      <PageTitle>Défis et paris</PageTitle>
      {vide && <Empty titre="Personne n’ose ?" texte="Défie quelqu’un ou lance un pari. Des gages, jamais d’argent." />}
      <div className="rangee">
        <Btn variante="primaire" className="plein" onClick={() => allerA('defi')}>Je défie</Btn>
        <Btn variante="primaire" className="plein" onClick={() => allerA('pari')}>On parie</Btn>
      </div>
      {gages.length > 0 && <CarteGages gages={gages} app={app} />}
      {donnees.defis.length > 0 && <h2>Les défis</h2>}
      {defisAMontrer(donnees.defis, moi.id).map(({ defi, lot }) => (lot ? <CarteDefiBande key={defi.id} lot={lot} app={app} /> : <CarteDefi key={defi.id} defi={defi} app={app} />))}
      {donnees.paris.length > 0 && <h2>Les paris</h2>}
      {donnees.paris.map((p) => <CartePari key={p.id} pari={p} app={app} />)}
    </div>
  )
}
