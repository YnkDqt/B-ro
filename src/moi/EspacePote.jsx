import { useEffect, useMemo, useState } from 'react'
import { chargerPote } from '../noyau/base-moi.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte } from '../noyau/temps.js'
import { Valeur } from '../records/Valeur.jsx'
import { detailTrail } from '../records/valeurs.js'
import { Erreur } from '../ui/atomes.jsx'
import { chiffres, recordsPerso } from './bilan.js'
import { Chiffres } from './Chiffres.jsx'
import { DetailPerso } from './DetailPerso.jsx'
import { historiqueFlechettes } from './flechettes.js'
import { HistoriqueFlechettes } from './HistoriqueFlechettes.jsx'

/** Les chiffres et les marques d'un pote dans ce groupe seulement : rien de ses autres groupes. */
export function EspacePote({ pote, app }) {
  const { groupe, donnees } = app
  const [lu, setLu] = useState(null)
  const [ouvert, setOuvert] = useState(null)
  useEffect(() => {
    let actif = true
    chargerPote(groupe.id, pote.id).then((r) => { if (actif) setLu(r) })
    return () => { actif = false }
  }, [groupe.id, pote.id, donnees.tour])
  const { bilan, persos, histo } = useMemo(() => (!lu || lu.erreur ? {} : {
    bilan: chiffres({ joueurs: groupe.joueurs, disciplines: groupe.disciplines, resultats: lu.resultats, estSoi: (j) => j.id === pote.id }),
    persos: recordsPerso({ disciplines: groupe.disciplines, performances: lu.performances.filter((p) => p.statut !== 'conteste'), userId: pote.user_id }),
    histo: historiqueFlechettes({ ...lu, ids: new Set([pote.id]) }),
  }), [lu, groupe, pote])
  if (lu?.erreur) return <Erreur>{messageErreur(lu.erreur)}</Erreur>
  if (!bilan) return null
  return (
    <>
      <h2>Ses chiffres ici</h2>
      <Chiffres bilan={bilan} qui="pote" />
      {histo && <><h2>Ses fléchettes</h2><HistoriqueFlechettes histo={histo} joueur={pote} /></>}
      {persos.length > 0 && (
        <>
          <h2>Ses meilleures marques</h2>
          <div>
            {persos.map((p) => (
              <button key={p.cle} type="button" className="ligne ligne--haute" onClick={() => setOuvert(p)}>
                <span className="ligne__libelle"><b>{p.record.nom}</b><small className="discret">{[detailTrail(p.meilleure), dateCourte(p.meilleure.realise_le)].filter(Boolean).join(', ')}</small></span>
                <Valeur valeur={p.meilleure.valeur} record={p.record} />
              </button>
            ))}
          </div>
        </>
      )}
      {ouvert && <DetailPerso perso={ouvert} app={app} joueur={pote} onFermer={() => setOuvert(null)} />}
    </>
  )
}
