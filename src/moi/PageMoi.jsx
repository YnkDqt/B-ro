import { useState } from 'react'
import { MesAnnuels } from '../annee/MesAnnuels.jsx'
import { anneeActive, miens } from '../annee/regles.js'
import { nommer } from '../groupes/joueurs.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte } from '../noyau/temps.js'
import { peutReprendre } from '../pages/accueil.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { ApporterRecords } from './ApporterRecords.jsx'
import { aApporter, situation } from './bilan.js'
import { DetailPerso } from './DetailPerso.jsx'
import { useMoi } from './useMoi.js'

function Chiffre({ valeur, nom }) {
  return <div className="chiffre"><span className="gros">{valeur}</span><span>{nom}</span></div>
}

/** Mon espace : records perso et chiffres, tous groupes réunis. */
export function PageMoi({ app }) {
  const { groupe, groupes, moi, userId, donnees, allerA } = app
  const { pret, persos, bilan, erreur } = useMoi(app)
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
            {persos.length > 0 && (
              <div>
                {persos.map((p) => (
                  <button key={p.cle} type="button" className="ligne ligne--haute" onClick={() => setOuvert(p)}>
                    <span className="ligne__libelle"><b>{p.record.nom}</b><small className="discret">{situation(p, { groupe, historique: donnees.historique, moiId: moi.id, nom })}, {dateCourte(p.meilleure.realise_le)}</small></span>
                    <span className="gros">{afficherValeur(p.meilleure.valeur, p.record)}</span>
                  </button>
                ))}
              </div>
            )}
            {liste.length > 0 && (
              <>
                <Btn onClick={() => setApport(true)}>Apporter {liste.length > 1 ? `${liste.length} records` : '1 record'} dans {groupe.nom}</Btn>
                {peutReprendre({ groupe, donnees, moiId: moi.id }) && <p className="discret">Tes potes avaient déjà écrit ton nom ? Dis-le d’abord sur l’accueil : après, ce ne sera plus possible.</p>}
              </>
            )}
            {!groupe.archive_le && <Btn variante="primaire" onClick={() => allerA('record')}>Noter une marque</Btn>}

            <h2>Tes objectifs {annee}</h2>
            <MesAnnuels app={app} liste={annuels} />
            <Btn onClick={() => allerA('annee', { annee })}>{annuels.length ? 'Voir ceux de la bande' : 'Fixer mes objectifs'}</Btn>

            <h2>Tes chiffres</h2>
            {bilan.matchs === 0 ? <p className="discret">Aucun match compté pour l’instant.</p> : (
              <>
                <div className="chiffres">
                  <Chiffre valeur={bilan.matchs} nom={bilan.matchs > 1 ? 'matchs' : 'match'} />
                  <Chiffre valeur={`${Math.round((bilan.victoires / bilan.matchs) * 100)}\u00a0%`} nom={`de victoires (${bilan.victoires})`} />
                  <Chiffre valeur={bilan.serie} nom={bilan.serie > 1 ? 'victoires d’affilée' : 'victoire d’affilée'} />
                </div>
                <div>
                  {bilan.jeu && <div className="ligne"><span className="ligne__libelle discret">Ton jeu</span><b>{bilan.jeu.nom}, {bilan.jeu.nb} {bilan.jeu.nb > 1 ? 'matchs' : 'match'}</b></div>}
                  {bilan.victime && <div className="ligne"><span className="ligne__libelle discret">Ta victime préférée</span><b>{bilan.victime.nom}, {bilan.victime.gagnes} à {bilan.victime.perdus}</b></div>}
                  {bilan.beteNoire && <div className="ligne"><span className="ligne__libelle discret">Ta bête noire</span><b>{bilan.beteNoire.nom}, {bilan.beteNoire.gagnes} à {bilan.beteNoire.perdus}</b></div>}
                </div>
              </>
            )}
          </>
        )}
      </div>
      {ouvert && <DetailPerso perso={ouvert} app={app} onFermer={() => setOuvert(null)} />}
      {apport && <ApporterRecords app={app} liste={liste} onFermer={() => setApport(false)} />}
    </>
  )
}
