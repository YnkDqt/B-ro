import { useEffect, useMemo, useState } from 'react'
import { murBadges } from '../badges/badges.js'
import { gagnesDansGroupe } from '../badges/gagnes.js'
import { MurBadges } from '../badges/MurBadges.jsx'
import { preuves } from '../badges/preuves.js'
import { chargerPote } from '../noyau/base-moi.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte } from '../noyau/temps.js'
import { recordActuel } from '../records/regles.js'
import { Valeur } from '../records/Valeur.jsx'
import { detailTrail } from '../records/valeurs.js'
import { Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { chiffres, coteACote, recordsPerso } from './bilan.js'
import { Chiffres } from './Chiffres.jsx'
import { DetailPerso } from './DetailPerso.jsx'
import { historiqueFlechettes } from './flechettes.js'
import { HistoriqueFlechettes } from './HistoriqueFlechettes.jsx'
import { useMoi } from './useMoi.js'

/** Nos records côte à côte, puis les marques et les chiffres d'un pote dans ce groupe seulement : rien de ses autres groupes. */
export function EspacePote({ pote, app }) {
  const { groupe, moi, donnees } = app
  const { persos: miens } = useMoi(app)
  const [lu, setLu] = useState(null)
  const [ouvert, setOuvert] = useState(null)
  useEffect(() => {
    let actif = true
    chargerPote(groupe.id, { id: pote.id, user_id: pote.user_id }).then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [groupe.id, pote.id, pote.user_id, donnees.tour])
  const { bilan, persos, histo, badges } = useMemo(() => {
    if (!lu || lu.erreur) return {}
    const source = { joueurs: groupe.joueurs, disciplines: groupe.disciplines, resultats: lu.resultats, estSoi: (j) => j.id === pote.id }
    const siens = recordsPerso({ disciplines: groupe.disciplines, performances: lu.performances.filter((p) => p.statut !== 'conteste'), userId: pote.user_id })
    const flechettes = historiqueFlechettes({ ...lu, ids: new Set([pote.id]) })
    return { bilan: chiffres(source), persos: siens, histo: flechettes, badges: murBadges(preuves({ ...source, persos: siens, histo: flechettes, gestes: lu.gestes, groupe: gagnesDansGroupe({ groupe, donnees, joueurId: pote.id, userId: app.userId }) })) }
  }, [lu, groupe, donnees, pote, app.userId])
  if (lu?.erreur) return <Erreur>{messageErreur(lu.erreur)}</Erreur>
  if (!bilan) return null
  const communs = coteACote(miens, persos)
  const seuls = persos.filter((p) => !communs.some((c) => c.cle === p.cle))
  const cote = (marque, joueur, devant, record) => <span className={devant ? 'cotes__devant' : undefined} style={styleJoueur(joueur)}><Valeur valeur={marque.valeur} record={record} /></span>
  return (
    <>
      {communs.length > 0 && (
        <>
          <h2>Vos records, côte à côte</h2>
          <div className="mur">
            {communs.map((c) => (
              <button key={c.cle} type="button" className="cotes" onClick={() => setOuvert(persos.find((p) => p.cle === c.cle))}>
                {cote(c.moi, moi, c.devant === 'moi', c.record)}
                <span><b>{c.record.nom}</b>{c.mot && <small>{c.mot}</small>}</span>
                {cote(c.lui, pote, c.devant === 'lui', c.record)}
              </button>
            ))}
          </div>
        </>
      )}
      {seuls.length > 0 && (
        <>
          <h2>{communs.length ? 'Ses autres marques' : 'Ses meilleures marques'}</h2>
          <div>
            {seuls.map((p) => (
              <button key={p.cle} type="button" className="ligne ligne--haute" onClick={() => setOuvert(p)}>
                <span className="ligne__libelle"><b>{p.record.nom}</b><small className="discret">{[detailTrail(p.meilleure), dateCourte(p.meilleure.realise_le), recordActuel(donnees.historique, p.record.id)?.joueur_id === pote.id && `record de ${groupe.nom}`].filter(Boolean).join(', ')}</small></span>
                <Valeur valeur={p.meilleure.valeur} record={p.record} />
              </button>
            ))}
          </div>
        </>
      )}
      <h2>Ses badges</h2>
      <MurBadges app={app} badges={badges} joueur={pote} sien />
      <h2>Ses chiffres ici</h2>
      <Chiffres bilan={bilan} qui="pote" />
      {histo && <><h2>Ses fléchettes</h2><HistoriqueFlechettes histo={histo} joueur={pote} /></>}
      {ouvert && <DetailPerso perso={ouvert} app={app} joueur={pote} onFermer={() => setOuvert(null)} />}
    </>
  )
}
