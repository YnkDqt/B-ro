import { modifierDiscipline } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Card, Erreur } from '../ui/atomes.jsx'

/** Jeux et records du groupe : on les range, on ne les supprime jamais (l'historique en dépend). */
export function CarteDisciplines({ groupe, onChange }) {
  const { agir, erreur, occupe } = useAction(onChange)
  return (
    <Card titre="Jeux et records">
      <p className="discret">Un nouveau jeu ou record se crée tout seul quand tu le notes. Ici, tu ranges ceux qui ne servent plus.</p>
      {groupe.disciplines.map((d) => (
        <div key={d.id} className="ligne">
          <span className="ligne__libelle"><b>{d.nom}</b> <span className="discret">{d.unite ? 'record' : 'jeu'}{d.archivee && ', rangé'}</span></span>
          <Btn disabled={occupe} onClick={() => agir(modifierDiscipline(d.id, { archivee: !d.archivee }))}>{d.archivee ? 'Remettre' : 'Ranger'}</Btn>
        </div>
      ))}
      <Erreur>{erreur}</Erreur>
    </Card>
  )
}
