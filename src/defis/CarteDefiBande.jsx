import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { annulerDefiBande } from '../noyau/base-paris.js'
import { dateCourte } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { droitsDefi, libelleDefi, pageNoter } from '../paris/regles.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, ConfirmDialog, Erreur } from '../ui/atomes.jsx'

/** Un défi lancé à toute la bande : où en est chacun. lot : les défis lancés ensemble. */
export function CarteDefiBande({ lot, app }) {
  const { groupe, moi, recharger } = app
  const [annuler, setAnnuler] = useState(false)
  const { agir, erreur, occupe } = useAction(() => { setAnnuler(false); recharger() })
  const [defi] = lot
  const discipline = groupe.disciplines.find((d) => d.id === defi.discipline_id)
  const nom = nommer(groupe, moi.id)
  const vivant = lot.some((d) => ['propose', 'en_cours'].includes(d.etat))
  const peutAnnuler = lot.some((d) => droitsDefi(d, moi.id).peutAnnuler)

  return (
    <section className="carte">
      <span className="carte__titre">{defi.auteur_id === moi.id ? 'Tu défies' : `${nom(defi.auteur_id)} défie`} toute la bande : {discipline?.nom}{discipline?.unite && `, faire mieux que ${afficherValeur(defi.valeur, discipline)}`}</span>
      <p className="discret">{vivant ? `Jusqu’au ${dateCourte(defi.limite)}.` : 'Terminé.'}{defi.gage && ` Le perdant : ${defi.gage}.`}</p>
      <div>
        {lot.map((d) => (
          <div key={d.id} className="ligne">
            <LienJoueur joueur={joueurDe(groupe, d.cible_id)} app={app} />
            <span className="ligne__libelle"><b>{nommer(groupe, moi.id, 'Toi')(d.cible_id)}</b><br /><span className="discret petit">{libelleDefi(d, moi.id, nom)}</span></span>
            {d.etat === 'en_cours' && discipline && <Btn onClick={() => app.allerA(...pageNoter(d, discipline))}>Noter</Btn>}
          </div>
        ))}
      </div>
      <Erreur>{erreur}</Erreur>
      {peutAnnuler && <Btn variante="danger" onClick={() => setAnnuler(true)}>Annuler ce qui n’est pas joué</Btn>}
      <ConfirmDialog ouvert={annuler} titre="Annuler ce défi ?" texte="Il disparaît pour ceux qui ne l’ont pas encore joué." libelleConfirmer="Annuler le défi"
        onConfirmer={() => { if (!occupe) agir(annulerDefiBande(defi.id)) }} onAnnuler={() => setAnnuler(false)} />
    </section>
  )
}
