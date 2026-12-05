import { useState } from 'react'
import { annulerDefi, repondreDefi } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateCourte, ilYA } from '../noyau/temps.js'
import { droitsDefi, libelleDefi, titreDefi } from '../paris/regles.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, ConfirmDialog } from '../ui/atomes.jsx'

export function CarteDefi({ defi, groupe, monJoueurId, allerA, onChange }) {
  const [erreur, setErreur] = useState(null)
  const [annuler, setAnnuler] = useState(false)
  const discipline = groupe.disciplines.find((d) => d.id === defi.discipline_id)
  const nom = (id) => (id === monJoueurId ? 'toi' : groupe.joueurs.find((j) => j.id === id)?.nom ?? '?')
  const droits = droitsDefi(defi, monJoueurId)
  const termine = ['reussi', 'rate', 'egalite', 'expire'].includes(defi.etat)
  const ton = droits.peutRepondre ? 'carte--accent' : defi.etat === 'reussi' || defi.etat === 'rate' ? 'carte--or' : ''

  async function agir(appel) {
    const { erreur: err } = await appel
    setErreur(messageErreur(err))
    setAnnuler(false)
    if (!err) onChange()
  }

  return (
    <section className={`carte ${ton}`}>
      <div className="carte__entete">
        <span className="carte__titre">{libelleDefi(defi, monJoueurId, nom)}</span>
        <span className="discret">{termine ? ilYA(defi.cree_le) : `avant le ${dateCourte(defi.limite)}`}</span>
      </div>
      <b>{titreDefi(defi, monJoueurId, nom)}</b>
      <p>
        {discipline?.unite
          ? <>{discipline.nom} : battre <span className="chiffre">{afficherValeur(defi.valeur, discipline.unite)}</span></>
          : <>Une partie de {discipline?.nom} : le premier résultat confirmé entre vous décide.</>}
      </p>
      {defi.message && <p className="discret">« {defi.message} »</p>}
      {defi.gage && <p className="discret">Gage : {defi.gage}{defi.debiteur_id && `, dû par ${nom(defi.debiteur_id)}`}</p>}
      {defi.etat === 'en_cours' && defi.cible_id === monJoueurId && discipline?.unite && (
        <p className="discret">Saisis ta performance avec le bouton +, elle compte une fois confirmée par un autre membre.</p>
      )}
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <div className="rangee">
        {droits.peutRepondre && <Btn variante="primaire" className="rangee__plein" onClick={() => agir(repondreDefi(defi.id, true))}>Relever le défi</Btn>}
        {droits.peutRepondre && <Btn className="rangee__plein" onClick={() => agir(repondreDefi(defi.id, false))}>Refuser</Btn>}
        {defi.etat === 'en_cours' && <Btn onClick={() => allerA('ajouter')}>Saisir</Btn>}
        {droits.peutAnnuler && <Btn variante="danger" onClick={() => setAnnuler(true)}>Annuler</Btn>}
      </div>
      <ConfirmDialog ouvert={annuler} titre="Annuler ce défi ?" texte="Il disparaît pour tout le groupe." libelleConfirmer="Annuler le défi" danger
        onConfirmer={() => agir(annulerDefi(defi.id))} onAnnuler={() => setAnnuler(false)} />
    </section>
  )
}
