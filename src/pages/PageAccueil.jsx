import { useState } from 'react'
import { concoursAMontrer } from '../concours/calcul.js'
import { CarteConcours } from '../concours/CarteConcours.jsx'
import { joueursActifs } from '../groupes/joueurs.js'
import { ReprendrePote } from '../groupes/ReprendrePote.jsx'
import { evenements } from '../journal/evenements.js'
import { BandeMarque } from '../journal/BandeMarque.jsx'
import { choisirSouvenir } from '../journal/souvenir.js'
import { Fil } from '../journal/Fil.jsx'
import { ProposerRecords } from '../moi/ProposerRecords.jsx'
import { jourLocal } from '../noyau/temps.js'
import { aVenir } from '../olympiades/calcul.js'
import { CarteOlympiade } from '../olympiades/CarteOlympiade.jsx'
import { CartePartie } from '../parties/CartePartie.jsx'
import { etatSaison } from '../pronos/calcul.js'
import { CartePronos } from '../pronos/CartePronos.jsx'
import { DetailPerf } from '../records/DetailPerf.jsx'
import { CarteSoiree } from '../resultats/CarteSoiree.jsx'
import { BandeMatch } from '../resultats/BandeMatch.jsx'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { soireeAffichee } from '../resultats/bilan.js'
import { Btn } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Annonces } from '../records/Annonces.jsx'
import { annoncesEnCours } from '../records/annonces.js'
import { CarteTournoi } from '../tournois/CarteTournoi.jsx'
import { tournoisEnCours } from '../tournois/tableau.js'
import { aFaire, peutApporter, peutReprendre } from './accueil.js'
import { AToiDeJouer } from './AToiDeJouer.jsx'
import { DansLeGroupe } from './DansLeGroupe.jsx'

const NB_NOUVELLES = 3
const NB_PARTIES = 2
const NB_ANNONCES = 3
const JOURS_PRONOS = 45

/** Trois blocs : ce qui t'attend, les dernières nouvelles, toi dans le groupe. Pour ajouter quelque chose : le bouton « + ». */
export function PageAccueil({ app }) {
  const { groupe, groupes, moi, userId, donnees, allerA } = app
  const [ouvert, setOuvert] = useState(null) // { genre, id } : à revoir, depuis « On t'attend »
  const [ancien, setAncien] = useState(false)
  const attente = aFaire({ groupe, donnees, userId, moiId: moi.id })
  const visees = annoncesEnCours(donnees.annonces).slice(0, NB_ANNONCES)
  const dejaVus = new Set([...attente.resultats, ...attente.performances, ...attente.aRevoir].map((x) => x.id).concat(visees.map((a) => `annonce-${a.id}-en_cours`)))
  const nouvelles = evenements({ groupe, donnees, moiId: moi.id }).filter((e) => !dejaVus.has(e.id))
  const souvenir = choisirSouvenir(donnees.anniversaire)
  const detail = ouvert && (ouvert.genre === 'match' ? donnees.resultats : donnees.performances).find((x) => x.id === ouvert.id)
  const tournois = tournoisEnCours(donnees.tournois)
  const olympiades = aVenir(donnees.olympiades, { aujourdhui: jourLocal(), bientot: true })
  const concours = concoursAMontrer(donnees.concours, userId)
  const pronos = donnees.pronos.filter((s) => etatSaison(s) === 'ouverte' && s.joueurs.includes(moi.id) && new Date(s.limite) - new Date() < JOURS_PRONOS * 86400000)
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
      {(donnees.parties.length > 0 || tournois.length > 0 || olympiades.length > 0 || concours.length > 0 || pronos.length > 0 || reprendre || soireeAffichee(donnees.soiree)) && (
        <div className="accueil__section">
          {concours.map((c) => <CarteConcours key={c.id} concours={c} app={app} />)}
          {pronos.map((s) => <CartePronos key={s.id} saison={s} app={app} />)}
          {olympiades.map((o) => <CarteOlympiade key={o.id} olympiade={o} app={app} />)}
          {donnees.parties.slice(0, NB_PARTIES).map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
          {donnees.parties.length > NB_PARTIES && <Btn variante="lien" onClick={() => allerA('jeux')}>Voir les {donnees.parties.length} parties en cours</Btn>}
          {tournois.slice(0, NB_PARTIES).map((t) => <CarteTournoi key={t.id} tournoi={t} app={app} />)}
          {reprendre && <ReprendrePote app={app} />}
          <CarteSoiree app={app} />
        </div>
      )}
      {groupes.length > 1 && peutApporter({ groupe, donnees, userId, moiId: moi.id }) && <ProposerRecords app={app} />}
      <AToiDeJouer app={app} attente={attente} onOuvrir={setOuvert} />

      <div className="accueil__colonnes">
        <section className="accueil__section">
          {visees.length > 0 && <><h2>C’est dit</h2><Annonces liste={visees} app={app} /></>}
          <h2>Dernières nouvelles</h2>
          <Fil liste={nouvelles.slice(0, NB_NOUVELLES)} app={app} />
          {nouvelles.length > NB_NOUVELLES && <Btn onClick={() => allerA('journal')}>Tout le journal</Btn>}
          {souvenir && (
            <>
              <h2>Il y a un an</h2>
              {souvenir.genre === 'match' ? <BandeMatch resultat={souvenir.element} groupe={groupe} moiId={moi.id} onOuvrir={() => setAncien(true)} />
                : <BandeMarque perf={souvenir.element} app={app} onOuvrir={() => allerA('fiche', { id: souvenir.element.discipline_id })} />}
            </>
          )}
        </section>
        <DansLeGroupe app={app} />
      </div>

      {ancien && souvenir && <DetailResultat resultat={souvenir.element} app={app} onFermer={() => setAncien(false)} />}
      {detail && ouvert.genre === 'match' && <DetailResultat resultat={detail} app={app} onFermer={() => setOuvert(null)} />}
      {detail && ouvert.genre === 'marque' && <DetailPerf perf={detail} app={app} onFermer={() => setOuvert(null)} />}
    </div>
  )
}
