import { useState } from 'react'
import { joueursActifs } from '../groupes/joueurs.js'
import { ReprendrePote } from '../groupes/ReprendrePote.jsx'
import { evenements } from '../journal/evenements.js'
import { Fil } from '../journal/Fil.jsx'
import { ProposerRecords } from '../moi/ProposerRecords.jsx'
import { CartePartie } from '../parties/CartePartie.jsx'
import { DetailPerf } from '../records/DetailPerf.jsx'
import { CarteSoiree } from '../resultats/CarteSoiree.jsx'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { soireeAffichee } from '../resultats/bilan.js'
import { Btn } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { aFaire, peutApporter, peutReprendre } from './accueil.js'
import { AToiDeJouer } from './AToiDeJouer.jsx'
import { DansLeGroupe } from './DansLeGroupe.jsx'

const NB_NOUVELLES = 3
const NB_PARTIES = 2

/** Trois blocs : ce qui t'attend, les dernières nouvelles, toi dans le groupe. Pour ajouter quelque chose : le bouton « + ». */
export function PageAccueil({ app }) {
  const { groupe, groupes, moi, userId, donnees, allerA } = app
  const [ouvert, setOuvert] = useState(null) // { genre, id } : à revoir, depuis « On t'attend »
  const attente = aFaire({ groupe, donnees, userId, moiId: moi.id })
  const dejaVus = new Set([...attente.resultats, ...attente.performances, ...attente.aRevoir].map((x) => x.id))
  const nouvelles = evenements({ groupe, donnees, moiId: moi.id }).filter((e) => !dejaVus.has(e.id))
  const detail = ouvert && (ouvert.genre === 'match' ? donnees.resultats : donnees.performances).find((x) => x.id === ouvert.id)
  const reprendre = peutReprendre({ groupe, donnees, moiId: moi.id })

  return (
    <div className="accueil">
      {joueursActifs(groupe, moi.id).length < 2 && !groupe.archive_le && (
        <div className="affiche" style={styleJoueur(moi)}>
          <h1>Tout seul, tu gagnes tout le temps.</h1>
          <p>Écris les noms de tes potes. Pas besoin qu’ils s’inscrivent pour commencer à compter les points.</p>
          <Btn variante="encre" onClick={() => allerA('bande')}>Ajouter mes potes</Btn>
        </div>
      )}
      {(donnees.parties.length > 0 || reprendre || soireeAffichee(donnees.soiree)) && (
        <div className="accueil__section">
          {donnees.parties.slice(0, NB_PARTIES).map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
          {donnees.parties.length > NB_PARTIES && <Btn variante="lien" onClick={() => allerA('jeux')}>Voir les {donnees.parties.length} parties en cours</Btn>}
          {reprendre && <ReprendrePote app={app} />}
          <CarteSoiree app={app} />
        </div>
      )}
      {groupes.length > 1 && peutApporter({ groupe, donnees, userId, moiId: moi.id }) && <ProposerRecords app={app} />}
      <AToiDeJouer app={app} attente={attente} onOuvrir={setOuvert} />

      <div className="accueil__colonnes">
        <section className="accueil__section">
          <h2>Dernières nouvelles</h2>
          <Fil liste={nouvelles.slice(0, NB_NOUVELLES)} app={app} />
          {nouvelles.length > NB_NOUVELLES && <Btn onClick={() => allerA('journal')}>Tout le journal</Btn>}
        </section>
        <DansLeGroupe app={app} />
      </div>

      {detail && ouvert.genre === 'match' && <DetailResultat resultat={detail} app={app} onFermer={() => setOuvert(null)} />}
      {detail && ouvert.genre === 'marque' && <DetailPerf perf={detail} app={app} onFermer={() => setOuvert(null)} />}
    </div>
  )
}
