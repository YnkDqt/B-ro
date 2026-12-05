import { useState } from 'react'
import { texteDelta } from '../classements/elo.js'
import { fermerSoiree, ouvrirSoiree } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, ConfirmDialog, Field, Modal } from '../ui/atomes.jsx'
import { lignesBilan, soireeAffichee } from './bilan.js'

/** Soirée : tous les résultats saisis pendant qu'elle est ouverte lui sont rattachés, avec un bilan à la fin. */
export function CarteSoiree({ groupe, donnees }) {
  const { soiree, bilan, recharger } = donnees
  const [modale, setModale] = useState(null)
  const [nom, setNom] = useState('')
  const [erreur, setErreur] = useState(null)
  const etat = soireeAffichee(soiree)
  const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  async function agir(appel) {
    const { erreur: err } = await appel
    setModale(null); setNom('')
    setErreur(messageErreur(err))
    recharger()
  }

  const lancer = <Btn onClick={() => setModale('ouvrir')}>Lancer une soirée</Btn>
  return (
    <>
      {etat ? (
        <Card titre={etat === 'ouverte' ? `Soirée en cours · depuis ${heure(soiree.debut)}` : 'Bilan de la soirée'}
          className={etat === 'ouverte' ? 'carte--accent' : ''}
          action={etat === 'ouverte' ? <Btn onClick={() => setModale('fermer')}>Terminer</Btn> : lancer}>
          <b>{soiree.nom}</b>
          {bilan.length === 0 ? (
            <p className="discret">Pas encore de résultat confirmé pendant cette soirée.</p>
          ) : (
            <div className="liste-lignes">
              {lignesBilan(bilan).map((l, i) => (
                <div key={l.joueur_id} className="ligne">
                  <span className="classement__rang">{i + 1}</span>
                  <span className="ligne__libelle">{l.nom} <span className="discret">· {l.victoires} victoire{l.victoires > 1 ? 's' : ''} sur {l.matchs}</span></span>
                  <span className={`chiffre ${Number(l.total) > 0 ? 'ok' : Number(l.total) < 0 ? 'ko' : ''}`}>{texteDelta(Number(l.total))}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <div className="rangee">{lancer}</div>
      )}
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <Modal ouvert={modale === 'ouvrir'} titre="Lancer une soirée" onFermer={() => setModale(null)}>
        <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); agir(ouvrirSoiree(groupe.id, nom)) }}>
          <Field libelle="Nom (facultatif)" maxLength={40} value={nom} placeholder="Soirée du jour" onChange={(e) => setNom(e.target.value)} />
          <p className="discret">Tous les résultats saisis jusqu’à la fin de la soirée y seront rattachés, avec un bilan.</p>
          <div className="modale__actions">
            <Btn onClick={() => setModale(null)}>Annuler</Btn>
            <Btn type="submit" variante="primaire">Lancer</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={modale === 'fermer'} titre="Terminer la soirée ?" libelleConfirmer="Terminer"
        texte="Les résultats saisis ensuite ne compteront plus dans son bilan."
        onConfirmer={() => agir(fermerSoiree(soiree.id))} onAnnuler={() => setModale(null)} />
    </>
  )
}
