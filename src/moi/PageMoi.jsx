import { useMemo, useState } from 'react'
import { Annuels } from '../annee/Annuels.jsx'
import { anneeActive, miens } from '../annee/regles.js'
import { murBadges } from '../badges/badges.js'
import { gagnesDansGroupe } from '../badges/gagnes.js'
import { MurBadges } from '../badges/MurBadges.jsx'
import { preuves } from '../badges/preuves.js'
import { nommer } from '../groupes/joueurs.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte } from '../noyau/temps.js'
import { peutReprendre } from '../pages/accueil.js'
import { parCategorie } from '../records/catalogue.js'
import { Valeur } from '../records/Valeur.jsx'
import { detailTrail } from '../records/valeurs.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { ApporterRecords } from './ApporterRecords.jsx'
import { aApporter, situation } from './bilan.js'
import { Chiffres } from './Chiffres.jsx'
import { DetailPerso } from './DetailPerso.jsx'
import { HistoriqueFlechettes } from './HistoriqueFlechettes.jsx'
import { useMoi } from './useMoi.js'

/** Mon espace : records perso et chiffres, tous groupes réunis. */
export function PageMoi({ app }) {
  const { groupe, groupes, moi, userId, donnees, allerA } = app
  const { pret, source, persos, bilan, histo, erreur } = useMoi(app)
  const badges = useMemo(() => source && murBadges(preuves({ ...source, persos, histo, groupe: gagnesDansGroupe({ groupe, donnees, joueurId: moi.id, userId }) })), [source, persos, histo, groupe, donnees, moi.id, userId])
  const [ouvert, setOuvert] = useState(null)
  const [apport, setApport] = useState(false)
  const nom = nommer(groupe, moi.id)
  const annee = anneeActive(donnees.annuels)
  const annuels = miens(donnees.annuels, userId, annee)
  const liste = groupe.archive_le ? [] : aApporter(persos, groupe)

  return (
    <>
      <div className="fiche__tete" style={styleJoueur(moi)}>
        <h1>{moi.nom}</h1>
        <span>{groupes.length > 1 ? `Tes ${groupes.length} groupes réunis` : groupe.nom}</span>
      </div>
      <div className="page">
        <Btn onClick={() => allerA('profil')}>Nom, couleur, notifications, compte</Btn>
        <Erreur>{messageErreur(erreur)}</Erreur>
        {!pret && !erreur && <p className="discret">Chargement…</p>}
        {pret && (
          <>
            <h2>Tes records perso</h2>
            {persos.length === 0 && <p className="discret">Rien encore. Un 10 km, des pompes, un lancer de tong : note ta première marque, elle te suivra dans tous tes groupes.</p>}
            {persos.length > 0 && <p className="discret">À toi tout de suite, personne n’a à valider. Seul le record d’un groupe attend un pote.</p>}
            {parCategorie(persos.map((p) => ({ ...p, categorie: p.record.categorie }))).map((g) => (
              <div key={g.nom}>
                <h3>{g.nom}</h3>
                {g.records.map((p) => (
                  <button key={p.cle} type="button" className="ligne ligne--haute" onClick={() => setOuvert(p)}>
                    <span className="ligne__libelle"><b>{p.record.nom}</b><small className="discret">{detailTrail(p.meilleure) && `${detailTrail(p.meilleure)}. `}{situation(p, { groupe, historique: donnees.historique, moiId: moi.id, nom })}, {dateCourte(p.meilleure.realise_le)}</small></span>
                    <Valeur valeur={p.meilleure.valeur} record={p.record} />
                  </button>
                ))}
              </div>
            ))}
            {liste.length > 0 && (
              <>
                <Btn onClick={() => setApport(true)}>Apporter {liste.length > 1 ? `${liste.length} records` : '1 record'} dans {groupe.nom}</Btn>
                {peutReprendre({ groupe, donnees, moiId: moi.id }) && <p className="discret">Tes potes avaient déjà écrit ton nom ? Dis-le d’abord sur l’accueil : après, ce ne sera plus possible.</p>}
              </>
            )}
            {!groupe.archive_le && <Btn variante="primaire" onClick={() => allerA('record')}>Nouveau record</Btn>}

            <h2>Tes objectifs {annee}</h2>
            <Annuels app={app} liste={annuels} />
            {annuels.length === 0 && <p className="discret">Rien encore. À quoi tu t’engages ?</p>}
            {!groupe.archive_le && <Btn variante="primaire" onClick={() => allerA('fixer', { annee })}>Fixer un objectif</Btn>}
            <Btn onClick={() => allerA('annee', { annee })}>Voir ceux de la bande</Btn>

            <h2>Tes badges</h2>
            <MurBadges app={app} badges={badges} joueur={moi} />

            <h2>Tes chiffres</h2>
            <Chiffres bilan={bilan} />

            {histo && <><h2>Tes fléchettes</h2><HistoriqueFlechettes histo={histo} joueur={moi} /></>}
            {!groupe.archive_le && <Btn onClick={() => allerA('entrainement')}>M’entraîner en solo</Btn>}
          </>
        )}
      </div>
      {ouvert && <DetailPerso perso={ouvert} app={app} onFermer={() => setOuvert(null)} />}
      {apport && <ApporterRecords app={app} liste={liste} onFermer={() => setApport(false)} />}
    </>
  )
}
