import { useState } from 'react'
import { ApercuAnnee } from '../annee/ApercuAnnee.jsx'
import { anneeDuBilan } from '../bilan/regles.js'
import { joueursActifs } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { ReprendrePote } from '../groupes/ReprendrePote.jsx'
import { tousLesJeux } from '../jeux/catalogue.js'
import { evenements } from '../journal/evenements.js'
import { Fil } from '../journal/Fil.jsx'
import { ProposerRecords } from '../moi/ProposerRecords.jsx'
import { CartePartie } from '../parties/CartePartie.jsx'
import { DetailPerf } from '../records/DetailPerf.jsx'
import { catalogue } from '../records/catalogue.js'
import { CaseRecord } from '../records/PageMur.jsx'
import { recordActuel } from '../records/regles.js'
import { CarteSoiree } from '../resultats/CarteSoiree.jsx'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { duelContre, rivalDe, titreDuel } from '../resultats/phrases.js'
import { Btn, Tuile } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Duel } from '../ui/joueur.jsx'
import { aFaire, peutApporter, peutReprendre } from './accueil.js'
import { AToiDeJouer } from './AToiDeJouer.jsx'

const NB_JOURNAL = 8
const NB_JEUX = 4
const NB_PARTIES = 2

export function PageAccueil({ app }) {
  const { groupe, groupes, moi, userId, donnees, allerA } = app
  const [ouvert, setOuvert] = useState(null) // { genre, id } : à revoir, depuis « À toi de jouer »
  const potes = joueursActifs(groupe, moi.id)
  const rival = rivalDe(donnees.duels, moi.id, potes)
  const duel = rival && duelContre(donnees.duels, moi.id, rival.id)
  const attente = aFaire({ groupe, donnees, userId, moiId: moi.id })
  const dejaVus = new Set([...attente.resultats, ...attente.performances, ...attente.aRevoir].map((x) => x.id))
  const journal = evenements({ groupe, donnees, moiId: moi.id }).filter((e) => !dejaVus.has(e.id))
  const records = catalogue(groupe)
  const tenus = donnees.historique.filter((h) => h.en_cours).slice(0, 3).map((h) => records.find((r) => r.id === h.discipline_id)).filter(Boolean)
  const libres = records.filter((r) => !recordActuel(donnees.historique, r.id)).slice(0, tenus.length ? 2 : 3)
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats).filter((j) => !j.idee).slice(0, NB_JEUX)
  const bilan = anneeDuBilan()
  const detail = ouvert && (ouvert.genre === 'match' ? donnees.resultats : donnees.performances).find((x) => x.id === ouvert.id)

  return (
    <div className="accueil">
      {potes.length < 2 && !groupe.archive_le ? (
        <div className="affiche" style={styleJoueur(moi)}>
          <h1>Tout seul, tu gagnes tout le temps.</h1>
          <p>Écris les noms de tes potes. Pas besoin qu’ils s’inscrivent pour commencer à compter les points.</p>
          <Btn variante="encre" onClick={() => allerA('bande')}>Ajouter mes potes</Btn>
        </div>
      ) : !groupe.archive_le && (
        <div className="accueil__tete">
          <div className="accueil__potes">{potes.map((p) => <LienJoueur key={p.id} joueur={p} app={app} />)}</div>
          <h1>On joue à quoi ?</h1>
          <div className="rangee accueil__jeux">
            {jeux.map((j) => <Tuile key={j.id} titre={j.nom} onClick={() => allerA('compter', { jeu: j.id })} />)}
            <Btn variante="primaire" onClick={() => allerA('jouer')}>Jouer</Btn>
          </div>
        </div>
      )}

      {donnees.parties.length > 0 && (
        <div className="accueil__section">
          {donnees.parties.slice(0, NB_PARTIES).map((p) => <CartePartie key={p.id} partie={p} app={app} />)}
          {donnees.parties.length > NB_PARTIES && <Btn variante="lien" onClick={() => allerA('jouer')}>Voir les {donnees.parties.length} parties en cours</Btn>}
        </div>
      )}
      {peutReprendre({ groupe, donnees, moiId: moi.id }) && <div className="accueil__section"><ReprendrePote app={app} /></div>}
      {groupes.length > 1 && peutApporter({ groupe, donnees, userId, moiId: moi.id }) && <ProposerRecords app={app} />}
      <AToiDeJouer app={app} attente={attente} onOuvrir={setOuvert} />

      <div className="accueil__colonnes">
        <section className="accueil__section">
          <h2>Le journal</h2>
          <Fil liste={journal.slice(0, NB_JOURNAL)} app={app} />
          {journal.length > NB_JOURNAL && <Btn onClick={() => allerA('journal')}>Tout le journal</Btn>}
        </section>
        <section className="accueil__section">
          <CarteSoiree app={app} />
          {rival && (
            <>
              <h2>Ton duel le plus joué</h2>
              <div className="accueil__duel">
                <Duel a={moi} b={rival} nomA="Toi" scoreA={duel.gagnes} scoreB={duel.perdus} libelle={`Voir ton duel avec ${rival.nom}`} onClick={() => allerA('pote', { id: rival.id })} />
              </div>
              <p className="fort">{titreDuel(duel, rival.nom)}</p>
            </>
          )}
          {bilan && donnees.resultats.length > 0 && (
            <div className="carte">
              <span className="carte__titre">{groupe.nom} en {bilan}</span>
              <p className="discret">Qui a tout gagné, le duel de l’année, vos records.</p>
              <Btn onClick={() => allerA('bilan', { annee: bilan })}>Voir le bilan</Btn>
            </div>
          )}
          <ApercuAnnee app={app} />
          <h2>{tenus.length ? 'Les derniers records' : 'Records à prendre'}</h2>
          {[...tenus, ...libres].map((r) => <CaseRecord key={r.id} record={r} app={app} />)}
          <Btn onClick={() => allerA('paris')}>Tous les défis et paris</Btn>
        </section>
      </div>

      {detail && ouvert.genre === 'match' && <DetailResultat resultat={detail} app={app} onFermer={() => setOuvert(null)} />}
      {detail && ouvert.genre === 'marque' && <DetailPerf perf={detail} app={app} onFermer={() => setOuvert(null)} />}
    </div>
  )
}
