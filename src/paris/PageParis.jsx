import { useState } from 'react'
import { CarteDefi } from '../defis/CarteDefi.jsx'
import { ModaleNouveauDefi } from '../defis/ModaleNouveauDefi.jsx'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { CarteGages } from './CarteGages.jsx'
import { CartePari } from './CartePari.jsx'
import { ModaleNouveauPari } from './ModaleNouveauPari.jsx'
import { gagesDus } from './regles.js'
import { useParisDefis } from './useParisDefis.js'

/** Paris entre amis, défis à distance et gages. Jamais d'argent. */
export function PageParis({ groupe, userId, allerA }) {
  const d = useParisDefis(groupe.id)
  const [modale, setModale] = useState(null)
  const monJoueurId = groupe.joueurs.find((j) => j.user_id === userId)?.id
  const gages = gagesDus(d.gages, monJoueurId)
  const vide = d.paris.length + d.defis.length + gages.length === 0

  if (!d.pret) return <p className="discret">Chargement…</p>
  return (
    <div className="pile">
      <PageTitle action={(
        <div className="rangee">
          <Btn onClick={() => setModale('defi')}>Défier</Btn>
          <Btn variante="primaire" onClick={() => setModale('pari')}>Parier</Btn>
        </div>
      )}>Paris & défis</PageTitle>
      {d.erreur && <p className="ko" role="alert">{messageErreur(d.erreur)}</p>}
      {vide && <Empty titre="Aucun pari ni défi" texte="Des gages, jamais d’argent. Parie sur la prochaine soirée ou défie quelqu’un sur son record." />}
      {gages.length > 0 && <CarteGages gages={gages} groupe={groupe} monJoueurId={monJoueurId} onChange={d.recharger} />}
      <div className="colonnes-paris">
        {d.defis.length > 0 && (
          <div className="pile">
            <h2 className="saisie__titre">Défis</h2>
            {d.defis.map((x) => <CarteDefi key={x.id} defi={x} groupe={groupe} monJoueurId={monJoueurId} allerA={allerA} onChange={d.recharger} />)}
          </div>
        )}
        {d.paris.length > 0 && (
          <div className="pile">
            <h2 className="saisie__titre">Paris</h2>
            {d.paris.map((p) => <CartePari key={p.id} pari={p} mises={d.mises} groupe={groupe} userId={userId} monJoueurId={monJoueurId} onChange={d.recharger} />)}
          </div>
        )}
      </div>
      <ModaleNouveauPari ouvert={modale === 'pari'} groupe={groupe} onFermer={() => setModale(null)} onCree={d.recharger} />
      <ModaleNouveauDefi ouvert={modale === 'defi'} groupe={groupe} monJoueurId={monJoueurId} onFermer={() => setModale(null)} onCree={d.recharger} />
    </div>
  )
}
