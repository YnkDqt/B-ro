import { joueurDe, nommer } from '../groupes/joueurs.js'
import { accepterObjectif, retirerObjectif } from '../noyau/base-objectifs.js'
import { useAction } from '../noyau/useAction.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { droitsObjectif, phraseObjectif, progressionObjectif } from './regles.js'

const NB_BARRES = 3

/** Objectifs à points du groupe, ou d'un seul record. */
export function ListeObjectifs({ app, disciplineId, titre = 'Objectifs à points' }) {
  const { groupe, moi, userId, donnees, allerA, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  const objectifs = donnees.objectifs.filter((o) => !disciplineId || o.discipline_id === disciplineId)
  const compte = (uid) => nommer(groupe, moi.id)(groupe.joueurs.find((j) => j.user_id === uid)?.id)

  return (
    <div className="pile">
      {titre && <h2>{titre}</h2>}
      {objectifs.length === 0 && <p className="discret">Aucun pour l’instant. Exemple : 10 km en 50:00 ou moins, 30 points dans la saison.</p>}
      {objectifs.map((o) => {
        const discipline = groupe.disciplines.find((d) => d.id === o.discipline_id)
        const droits = droitsObjectif(o, userId, groupe.role === 'proprietaire')
        const reussis = donnees.atteints.filter((a) => a.objectif_id === o.id)
        if (!discipline) return null
        return (
          <div key={o.id} className="carte">
            <div className="ligne">
              <span className="ligne__libelle"><b>{phraseObjectif(o, discipline)}</b><br /><span className="discret petit">
                {!o.accepte_le ? `Proposé par ${compte(o.propose_par)}, un autre inscrit doit accepter` : reussis.length ? `Réussi cette saison par ${reussis.length} joueur${reussis.length > 1 ? 's' : ''}` : 'Personne cette saison'}
              </span></span>
              <span className="gros">+{o.points}</span>
            </div>
            {o.accepte_le && progressionObjectif(o, discipline, donnees.marques, donnees.atteints).filter((p, i) => i < NB_BARRES || p.joueurId === moi.id).map((p) => (
              <div key={p.joueurId} className="annuel" style={styleJoueur(joueurDe(groupe, p.joueurId))}>
                <span className="annuel__haut"><span><b>{nommer(groupe, moi.id, 'Toi')(p.joueurId)}</b> <span className="discret">{p.reussi ? 'réussi' : p.part === 1 ? 'fait, reste la photo ou la confirmation' : `${Math.floor(p.part * 100)}\u00a0%`}</span></span><b>{afficherValeur(p.valeur, discipline)}</b></span>
                <span className="jauge" aria-hidden="true"><span style={{ width: `${p.part * 100}%` }} /></span>
              </div>
            ))}
            <div className="rangee">
              {droits.peutAccepter && <Btn variante="primaire" disabled={occupe} onClick={() => agir(accepterObjectif(o.id))}>D’accord</Btn>}
              {droits.peutRetirer && <Btn variante="danger" disabled={occupe} onClick={() => agir(retirerObjectif(o.id))}>{o.accepte_le ? 'Retirer' : 'Écarter'}</Btn>}
            </div>
          </div>
        )
      })}
      <Erreur>{erreur}</Erreur>
      <Btn onClick={() => allerA('objectif', { disciplineId })}>Ajouter un objectif</Btn>
    </div>
  )
}
