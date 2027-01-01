import { useState } from 'react'
import { enumerer, nommer } from '../groupes/joueurs.js'
import { annulerPari, confirmerPari, contesterPari, miser, resoudrePari } from '../noyau/base-paris.js'
import { dateCourte } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, ConfirmDialog, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { avancement, droitsPari, estDuPari, etatPari, monChoix, repartition } from './regles.js'

export function CartePari({ pari, app }) {
  const { groupe, moi, userId, donnees, recharger } = app
  const [trancher, setTrancher] = useState(false)
  const [annuler, setAnnuler] = useState(false)
  const { agir, erreur, occupe } = useAction(() => { setTrancher(false); setAnnuler(false); recharger() })
  const etat = etatPari(pari)
  const droits = droitsPari(pari, userId, moi.id)
  const mien = monChoix(pari, donnees.mises, moi.id)
  const nom = nommer(groupe, moi.id, 'Toi')
  const compte = (uid) => nommer(groupe, moi.id)(groupe.joueurs.find((j) => j.user_id === uid)?.id)
  const reponse = pari.options[pari.gagnante - 1]
  const plusTard = pari.verdict_le > pari.ferme_le ? ` Verdict le ${dateCourte(pari.verdict_le)}.` : ''
  const chemin = avancement(pari)
  const dedans = estDuPari(pari, moi.id)
  const info = {
    ouvert: !dedans ? `Ils répondent jusqu’au ${dateCourte(pari.ferme_le)}.${plusTard}` : mien ? `Tu peux changer d’avis jusqu’au ${dateCourte(pari.ferme_le)}.${plusTard}` : `Touche ta réponse, jusqu’au ${dateCourte(pari.ferme_le)}.${plusTard}`,
    scelle: `Les réponses sont scellées. Verdict le ${dateCourte(pari.verdict_le)}.`,
    clos: 'C’est fermé. Alors, qui avait raison ?',
    a_confirmer: `${pari.resolu_par === userId ? 'Tu dis' : `D’après ${compte(pari.resolu_par)}`} : « ${reponse} ».${droits.peutConfirmer ? ' C’est vrai ?' : pari.entre ? ' Un de ceux qui ont parié doit confirmer.' : ' Un autre inscrit doit confirmer.'}`,
    resolu: `Bonne réponse : « ${reponse} ».`,
  }[etat]

  function choisir(numero) {
    if (occupe) return
    if (trancher) agir(resoudrePari(pari.id, numero))
    else if (numero !== mien) agir(miser(pari.id, numero))
  }

  return (
    <section className="carte">
      <span className="carte__titre">Pari : {pari.question}</span>
      {pari.entre && <p className="fort">Entre {enumerer(pari.entre.map(nommer(groupe, moi.id)))}</p>}
      {chemin && (
        <div className="pile" style={styleJoueur(groupe.joueurs.find((j) => j.user_id === pari.cree_par))}>
          <span className="jauge" aria-hidden="true"><span style={{ width: `${chemin.part * 100}%` }} /></span>
          <span className="discret petit">Commencé le {dateCourte(chemin.debut)}. {chemin.reste}.</span>
        </div>
      )}
      <p className="discret">{trancher ? 'Touche la bonne réponse.' : info}</p>
      {repartition(pari, donnees.mises).map((o) => {
        const contenu = <span className="ligne__libelle">{o.libelle}{o.joueurs.length > 0 && <small>{enumerer(o.joueurs.map(nom))}</small>}</span>
        const gagnante = pari.gagnante === o.numero
        return trancher || droits.peutMiser ? (
          <button key={o.numero} type="button" className="option-pari" aria-pressed={!trancher && mien === o.numero} onClick={() => choisir(o.numero)}>{contenu}</button>
        ) : (
          <div key={o.numero} className={`option-pari${gagnante ? ' option-pari--gagnante' : ''}`}>{contenu}</div>
        )
      })}
      {pari.gage && <p className="discret">Ceux qui se trompent : {pari.gage}</p>}
      <Erreur>{erreur}</Erreur>
      {droits.peutConfirmer && (
        <div className="rangee">
          <Btn className="plein" disabled={occupe} onClick={() => agir(confirmerPari(pari.id))}>Oui, c’est vrai</Btn>
          <Btn className="plein" disabled={occupe} onClick={() => agir(contesterPari(pari.id))}>Non</Btn>
        </div>
      )}
      {(droits.peutProposer || droits.peutAnnuler) && (
        <div className="rangee">
          {droits.peutProposer && <Btn onClick={() => setTrancher(!trancher)}>{trancher ? 'Retour' : 'On a la réponse'}</Btn>}
          {droits.peutAnnuler && !trancher && <Btn variante="danger" onClick={() => setAnnuler(true)}>Annuler le pari</Btn>}
        </div>
      )}
      <ConfirmDialog ouvert={annuler} titre="Annuler ce pari ?" texte="Il disparaît pour tout le monde." libelleConfirmer="Annuler le pari"
        onConfirmer={() => agir(annulerPari(pari.id))} onAnnuler={() => setAnnuler(false)} />
    </section>
  )
}
