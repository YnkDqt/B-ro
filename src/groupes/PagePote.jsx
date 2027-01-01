import { useState } from 'react'
import { Annuels } from '../annee/Annuels.jsx'
import { anneeActive, dansGroupe } from '../annee/regles.js'
import { EspacePote } from '../moi/EspacePote.jsx'
import { enTemps } from '../jeux/catalogue.js'
import { ilYA } from '../noyau/temps.js'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { duelContre, texteScore, titreDuel } from '../resultats/phrases.js'
import { campsDe } from '../resultats/regles.js'
import { titresDe } from '../titres/titres.js'
import { Btn, Empty } from '../ui/atomes.jsx'
import { Duel } from '../ui/joueur.jsx'
import { joueurDe } from './joueurs.js'
import { ModaleSeparer } from './ModaleSeparer.jsx'
import { ReglerPote } from './ReglerPote.jsx'

/** Mon face-à-face avec un pote, puis son espace dans ce groupe. params.id : son joueur. */
export function PagePote({ app, params }) {
  const { groupe, moi, donnees, allerA } = app
  const [ouvert, setOuvert] = useState(null)
  const [regler, setRegler] = useState(false)
  const [separer, setSeparer] = useState(false)
  const pote = joueurDe(groupe, params.id)
  if (!pote) return <div className="page"><Empty titre="Ce joueur n’est plus là." action={<Btn onClick={() => allerA('bande')}>Voir la bande</Btn>} /></div>

  const duel = duelContre(donnees.duels, moi.id, pote.id)
  const matchs = donnees.resultats.map((r) => {
    const camps = campsDe(r)
    const mien = camps.find((c) => c.joueurs.includes(moi.id))
    const sien = camps.find((c) => c.joueurs.includes(pote.id))
    return mien && sien && mien !== sien ? { r, mien, sien } : null
  }).filter(Boolean)
  const titres = titresDe(donnees.titres, pote.id)
  const annee = anneeActive(donnees.annuels)
  const annuels = pote.user_id ? dansGroupe(donnees.annuels, groupe.id, annee).filter((o) => o.user_id === pote.user_id) : []

  return (
    <>
      <Duel a={moi} b={pote} nomA="Toi" scoreA={duel.gagnes} scoreB={duel.perdus} />
      <div className="page">
        <h1>{titreDuel(duel, pote.nom)}</h1>
        {titres.length > 0 && <p className="fort">Champion du monde : {titres.map((t) => groupe.disciplines.find((d) => d.id === t.discipline_id)?.nom).join(', ')}.</p>}
        {pote.actif && (
          <>
            <Btn variante="primaire" onClick={() => allerA('match', { a: [moi.id], b: [pote.id] })}>Noter un match contre {pote.nom}</Btn>
            <Btn onClick={() => allerA('defi', { cible: pote.id })}>Lancer un défi</Btn>
          </>
        )}
        {annuels.length > 0 && <><h2>Ses objectifs {annee}</h2><Annuels app={app} liste={annuels} joueur={pote} /></>}
        <h2>Vos derniers matchs</h2>
        {matchs.length === 0 && <p className="discret">Aucun match entre vous. Il faut régler ça.</p>}
        <div>
          {matchs.slice(0, 10).map(({ r, mien, sien }) => (
            <button key={r.id} type="button" className="ligne" onClick={() => setOuvert(r)}>
              <span className="ligne__libelle"><b>{groupe.disciplines.find((d) => d.id === r.discipline_id)?.nom}</b> <span className="discret">{ilYA(r.joue_le)}{r.statut !== 'confirme' && ', à confirmer'}</span></span>
              <b>{mien.rang === sien.rang ? 'Égalité' : mien.rang < sien.rang ? 'Gagné' : 'Perdu'} {texteScore(mien.score, sien.score, enTemps(groupe.disciplines.find((d) => d.id === r.discipline_id)))}</b>
            </button>
          ))}
        </div>
        <EspacePote pote={pote} app={app} />
        {pote.invite && pote.actif && <Btn variante="lien" onClick={() => setRegler(true)}>Changer sa couleur, son nom, ou le retirer</Btn>}
        {groupe.role === 'proprietaire' && pote.user_id && pote.actif && !groupe.archive_le && <Btn variante="lien" onClick={() => setSeparer(true)}>{pote.nom} a pris le mauvais profil ?</Btn>}
      </div>
      {ouvert && <DetailResultat resultat={ouvert} app={app} onFermer={() => setOuvert(null)} />}
      {separer && <ModaleSeparer pote={pote} app={app} onFermer={() => setSeparer(false)} />}
      {regler && <ReglerPote pote={pote} app={app} onFermer={() => setRegler(false)} />}
    </>
  )
}
