import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { annulerDefi, repondreDefi } from '../noyau/base-paris.js'
import { dateCourte } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { droitsDefi, libelleDefi, lotDe, pageNoter, titreDefi } from '../paris/regles.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, ConfirmDialog, Erreur } from '../ui/atomes.jsx'

export function CarteDefi({ defi, app }) {
  const { groupe, moi, allerA, recharger } = app
  const [annuler, setAnnuler] = useState(false)
  const { agir, erreur, occupe } = useAction(() => { setAnnuler(false); recharger() })
  const discipline = groupe.disciplines.find((d) => d.id === defi.discipline_id)
  const nom = nommer(groupe, moi.id)
  const droits = droitsDefi(defi, moi.id)
  const vivant = ['propose', 'en_cours'].includes(defi.etat)
  const autre = defi.auteur_id === moi.id ? defi.cible_id : defi.auteur_id
  const quoi = discipline?.unite ? `${discipline.nom}, faire mieux que ${afficherValeur(defi.valeur, discipline)}` : discipline?.nom
  const bande = lotDe(app.donnees.defis, defi).length > 1

  return (
    <section className="carte a-faire">
      <LienJoueur joueur={joueurDe(groupe, autre)} app={app} />
      <div>
        <span className="carte__titre">{titreDefi(defi, moi.id, nom)} : {quoi}</span>
        <p className="discret">
          {libelleDefi(defi, moi.id, nom)}{vivant && `, jusqu’au ${dateCourte(defi.limite)}`}.
          {bande && ' Toute la bande est défiée.'}
          {defi.message && ` « ${defi.message} »`}
          {defi.gage && ` Le perdant : ${defi.gage}.`}
        </p>
        <Erreur>{erreur}</Erreur>
        {droits.peutRepondre && (
          <div className="rangee">
            <Btn className="plein" disabled={occupe} onClick={() => agir(repondreDefi(defi.id, true))}>Je relève</Btn>
            <Btn className="plein" disabled={occupe} onClick={() => agir(repondreDefi(defi.id, false))}>Pas cette fois</Btn>
          </div>
        )}
        {(defi.etat === 'en_cours' || droits.peutAnnuler) && (
          <div className="rangee">
            {defi.etat === 'en_cours' && discipline && <Btn onClick={() => allerA(...pageNoter(defi, discipline))}>Noter le résultat</Btn>}
            {droits.peutAnnuler && <Btn variante="danger" onClick={() => setAnnuler(true)}>Annuler</Btn>}
          </div>
        )}
      </div>
      <ConfirmDialog ouvert={annuler} titre="Annuler ce défi ?" texte="Il disparaît pour tout le monde." libelleConfirmer="Annuler le défi"
        onConfirmer={() => agir(annulerDefi(defi.id))} onAnnuler={() => setAnnuler(false)} />
    </section>
  )
}
