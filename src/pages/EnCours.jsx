import { concoursAMontrer } from '../concours/calcul.js'
import { CarteConcours } from '../concours/CarteConcours.jsx'
import { jourLocal } from '../noyau/temps.js'
import { aVenir } from '../olympiades/calcul.js'
import { CarteOlympiade } from '../olympiades/CarteOlympiade.jsx'
import { CartePartie } from '../parties/CartePartie.jsx'
import { etatSaison, quand } from '../pronos/calcul.js'
import { CartePronos } from '../pronos/CartePronos.jsx'
import { enCours, etatFin, parFin } from '../saisons/calcul.js'
import { CarteTournoi } from '../tournois/CarteTournoi.jsx'
import { tournoisEnCours } from '../tournois/tableau.js'
import { Btn } from '../ui/atomes.jsx'

const NB_CARTES = 2
const NB_LONGUES = 4
const JOURS_PRONOS = 45

/** Tout ce qui est en cours dans le groupe : une carte pour ce qui se joue maintenant, une ligne pour ce qui dure des mois. court : la version de l'accueil. */
export function EnCours({ app, court = false }) {
  const { groupe, moi, userId, donnees, allerA } = app
  const limite = (liste, n) => (court ? liste.slice(0, n) : liste)
  const aRemplir = (s) => etatSaison(s) === 'ouverte' && s.joueurs.includes(moi.id) && new Date(s.limite) - new Date() < JOURS_PRONOS * 86400000
  const pronos = donnees.pronos.filter((s) => etatSaison(s) !== 'finie')
  const tournois = tournoisEnCours(donnees.tournois)
  const cartes = [
    ...concoursAMontrer(donnees.concours, userId).map((c) => <CarteConcours key={c.id} concours={c} app={app} />),
    ...pronos.filter(aRemplir).map((s) => <CartePronos key={s.id} saison={s} app={app} />),
    ...aVenir(donnees.olympiades, { aujourdhui: jourLocal(), bientot: court }).map((o) => <CarteOlympiade key={o.id} olympiade={o} app={app} />),
    ...limite(donnees.parties, NB_CARTES).map((p) => <CartePartie key={p.id} partie={p} app={app} />),
    ...limite(tournois, NB_CARTES).map((t) => <CarteTournoi key={t.id} tournoi={t} app={app} />),
  ]
  const longues = [
    ...parFin(donnees.saisons.filter(enCours)).map((s) => ({ id: s.id, titre: `${groupe.disciplines.find((d) => d.id === s.discipline_id)?.nom ?? 'Jeu'} ${s.nom}`, detail: etatFin(s), vers: ['jeu', { id: s.discipline_id }] })),
    ...pronos.filter((s) => !aRemplir(s)).map((s) => ({ id: s.id, titre: `Pronos foot ${s.nom}`, detail: etatSaison(s) === 'ouverte' ? `À remplir jusqu’au ${quand(s.limite)}` : 'Tout est révélé, la saison se joue', vers: ['saisonPronos', { id: s.id }] })),
  ]
  const caches = court ? Math.max(0, donnees.parties.length - NB_CARTES) + Math.max(0, tournois.length - NB_CARTES) + Math.max(0, longues.length - NB_LONGUES) : 0
  if (cartes.length + longues.length === 0) return null
  return (
    <section className={court ? 'accueil__section' : 'pile'}>
      <h2>En cours</h2>
      {cartes}
      {longues.length > 0 && (
        <div>
          {limite(longues, NB_LONGUES).map((l) => (
            <button key={l.id} type="button" className="ligne ligne--haute" onClick={() => allerA(...l.vers)}>
              <span className="ligne__libelle"><b>{l.titre}</b><small className="discret">{l.detail}</small></span><span aria-hidden="true" className="chevron">›</span>
            </button>
          ))}
        </div>
      )}
      {caches > 0 && <Btn variante="lien" onClick={() => allerA('jeux')}>Tout ce qui est en cours</Btn>}
    </section>
  )
}
