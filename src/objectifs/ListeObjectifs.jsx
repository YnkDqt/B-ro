import { joueurDe, nommer } from '../groupes/joueurs.js'
import { accepterObjectif, retirerObjectif } from '../noyau/base-objectifs.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { droitsObjectif, phraseObjectif } from './regles.js'

/** Objectifs maison du groupe, ou d'un seul record. */
export function ListeObjectifs({ app, disciplineId }) {
  const { groupe, moi, userId, donnees, allerA, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  const objectifs = donnees.objectifs.filter((o) => !disciplineId || o.discipline_id === disciplineId)
  const compte = (uid) => nommer(groupe, moi.id)(groupe.joueurs.find((j) => j.user_id === uid)?.id)

  return (
    <div className="pile">
      <h2>{disciplineId ? 'Les objectifs' : 'Vos objectifs'}</h2>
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
            {reussis.length > 0 && <div className="rangee">{reussis.map((a) => <Jeton key={a.joueur_id} joueur={joueurDe(groupe, a.joueur_id)} />)}</div>}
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
