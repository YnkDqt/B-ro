import { modifierDiscipline } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur } from '../ui/atomes.jsx'

/** Jeux ou records rangés : rien n'est effacé, on les remet d'un geste. */
export function Ranges({ disciplines, onChange }) {
  const { agir, erreur, occupe } = useAction(onChange)
  if (disciplines.length === 0) return null
  return (
    <section className="pile">
      <h2>Rangés</h2>
      <p className="discret">Leur historique est gardé.</p>
      {disciplines.map((d) => (
        <div key={d.id} className="ligne">
          <b className="ligne__libelle">{d.nom}</b>
          <Btn disabled={occupe} onClick={() => agir(modifierDiscipline(d.id, { archivee: false }))}>Remettre</Btn>
        </div>
      ))}
      <Erreur>{erreur}</Erreur>
    </section>
  )
}
