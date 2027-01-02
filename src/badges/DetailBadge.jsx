import { useState } from 'react'
import { chargerResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte } from '../noyau/temps.js'
import { DetailResultat } from '../resultats/DetailResultat.jsx'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'

const PAS = 5

/** Pourquoi ce badge : les paliers et leur date, puis ce qui a compté. Une ligne du groupe ouvert mène à son match, son record ou son trophée ; celles des autres groupes se lisent seulement. */
export function DetailBadge({ badge: b, app, onFermer }) {
  const { groupe, groupes, donnees, allerA } = app
  const [nb, setNb] = useState(PAS)
  const [match, setMatch] = useState(null)
  const [erreur, setErreur] = useState(null)

  async function ouvrir(x) {
    if (x.vers) return allerA(...x.vers)
    setErreur(null)
    const connu = donnees.resultats.find((r) => r.id === x.match)
    const { resultat, erreur: err } = connu ? { resultat: connu } : await chargerResultat(x.match)
    if (resultat) setMatch(resultat)
    else setErreur(err ? messageErreur(err) : 'Ce match n’est plus là.')
  }

  if (match) return <DetailResultat resultat={match} app={app} onFermer={() => setMatch(null)} />
  return (
    <Modal ouvert titre={b.nom} onFermer={onFermer}>
      <p className="fort">{b.texte}.</p>
      <p className="discret">{b.suite ? `${b.niveau ? 'Prochain palier' : 'Pour le gagner'} : ${b.suite}.` : 'Dernier palier atteint. Respect.'}</p>
      {b.etapes.some((e) => e.le) && (
        <div>
          <h3>Paliers</h3>
          {b.etapes.map((e) => <div key={e.texte} className="ligne"><span className="ligne__libelle">{e.texte}</span>{e.le && <b>{dateCourte(e.le)}</b>}</div>)}
        </div>
      )}
      {b.liste.length > 0 && (
        <div>
          <h3>{b.recap}</h3>
          {b.liste.slice(0, nb).map((x) => {
            const ici = x.groupeId === groupe.id
            const Balise = ici ? 'button' : 'div'
            return (
              <Balise key={x.cle} className="ligne ligne--haute" {...(ici && { type: 'button', onClick: () => ouvrir(x) })}>
                <span className="ligne__libelle"><b>{x.titre}</b><small className="discret">{[x.texte, x.le && dateCourte(x.le), !ici && groupes.find((g) => g.id === x.groupeId)?.nom].filter(Boolean).join(', ')}</small></span>
                {ici && <span aria-hidden="true" className="chevron">›</span>}
              </Balise>
            )
          })}
        </div>
      )}
      {b.liste.length > nb && <Btn onClick={() => setNb(nb + 4 * PAS)}>En voir plus</Btn>}
      <Erreur>{erreur}</Erreur>
      <Btn onClick={onFermer}>Fermer</Btn>
    </Modal>
  )
}
