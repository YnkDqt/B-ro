import { useState } from 'react'
import { annulerPari, confirmerPari, contesterPari, miser, resoudrePari } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte, ilYA } from '../noyau/temps.js'
import { Btn, ConfirmDialog } from '../ui/atomes.jsx'
import { droitsPari, etatPari, monChoix, repartition } from './regles.js'

export function CartePari({ pari, mises, groupe, userId, monJoueurId, onChange }) {
  const [erreur, setErreur] = useState(null)
  const [proposer, setProposer] = useState(false)
  const [annuler, setAnnuler] = useState(false)
  const etat = etatPari(pari)
  const droits = droitsPari(pari, userId)
  const mien = monChoix(pari, mises, monJoueurId)
  const nomJoueur = (id) => groupe.joueurs.find((j) => j.id === id)?.nom ?? '?'
  const nomUser = (uid) => (uid === userId ? 'toi' : groupe.joueurs.find((j) => j.user_id === uid)?.nom ?? 'quelqu’un')
  const tranche = pari.statut === 'a_confirmer' || pari.statut === 'resolu'

  async function agir(appel) {
    const { erreur: err } = await appel
    setErreur(messageErreur(err))
    if (!err) { setProposer(false); setAnnuler(false); onChange() }
  }
  function choisir(numero) {
    if (proposer) return agir(resoudrePari(pari.id, numero))
    if (droits.peutMiser && numero !== mien) return agir(miser(pari.id, numero))
    return null
  }

  const etiquette = {
    ouvert: `Ouvert jusqu’au ${dateCourte(pari.ferme_le)}`,
    clos: 'Clos : qui a raison ?',
    a_confirmer: droits.peutConfirmer ? 'À toi de confirmer' : 'Réponse à confirmer',
    resolu: 'Résolu',
  }[etat]
  const cliquable = proposer || droits.peutMiser

  return (
    <section className={`carte ${droits.peutConfirmer ? 'carte--accent' : ''}`}>
      <div className="carte__entete">
        <span className="carte__titre">{etiquette}</span>
        <span className="discret">{nomUser(pari.cree_par)} · {ilYA(pari.cree_le)}</span>
      </div>
      <b>{pari.question}</b>
      <div className="options-pari" role="group" aria-label="Réponses">
        {repartition(pari, mises).map((o) => {
          const gagnante = tranche && o.numero === pari.gagnante
          const contenu = (
            <>
              <span className="ligne__libelle">
                {o.libelle}{gagnante && <span className="ok"> · {pari.statut === 'resolu' ? 'bonne réponse' : 'réponse proposée'}</span>}
                {o.joueurs.length > 0 && <span className="option-pari__noms"><br />{o.joueurs.map(nomJoueur).join(', ')}</span>}
              </span>
              <span className="chiffre">{o.joueurs.length}</span>
            </>
          )
          const classe = `option-pari ${gagnante ? 'option-pari--gagnante' : ''}`
          return cliquable ? (
            <button key={o.numero} type="button" className={classe} aria-pressed={!proposer && mien === o.numero} onClick={() => choisir(o.numero)}>{contenu}</button>
          ) : (
            <div key={o.numero} className={classe}>{contenu}</div>
          )
        })}
      </div>
      {pari.gage && <p className="discret">Gage pour les perdants : {pari.gage}</p>}
      {pari.statut === 'a_confirmer' && <p className="discret">Réponse proposée par {nomUser(pari.resolu_par)}, un autre membre doit confirmer.</p>}
      {proposer && <p className="discret">Touche la bonne réponse.</p>}
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <div className="rangee">
        {droits.peutConfirmer && <Btn variante="primaire" className="rangee__plein" onClick={() => agir(confirmerPari(pari.id))}>Confirmer</Btn>}
        {droits.peutConfirmer && <Btn className="rangee__plein" onClick={() => agir(contesterPari(pari.id))}>Contester</Btn>}
        {droits.peutProposer && <Btn aria-pressed={proposer} onClick={() => setProposer(!proposer)}>{proposer ? 'Retour' : 'Donner la réponse'}</Btn>}
        {droits.peutAnnuler && <Btn variante="danger" onClick={() => setAnnuler(true)}>Annuler</Btn>}
      </div>
      <ConfirmDialog ouvert={annuler} titre="Annuler ce pari ?" texte="Il disparaît pour tout le groupe." libelleConfirmer="Annuler le pari" danger
        onConfirmer={() => agir(annulerPari(pari.id))} onAnnuler={() => setAnnuler(false)} />
    </section>
  )
}
