import { nommer } from '../groupes/joueurs.js'
import { Question } from '../ui/atomes.jsx'
import { recordActuel } from './regles.js'
import { afficherValeur } from './valeurs.js'

/** Où va ma marque : mes records d'office, et les groupes que je coche. cibles : [{ groupe, moi, donnees, cible }]. */
export function OuCaVa({ cibles, voulus, onBasculer }) {
  const aBattre = ({ groupe, moi, donnees, cible }) => {
    const actuel = recordActuel(donnees.historique, cible.id)
    return actuel ? `À battre : ${afficherValeur(actuel.valeur, cible)}, ${nommer(groupe, moi.id)(actuel.joueur_id)}` : 'Personne ne l’a encore'
  }
  return (
    <Question titre="Ça va où ?">
      <div className="option-pari">
        <span className="coche" aria-hidden="true">✓</span>
        <span className="ligne__libelle">Tes records à toi<small>Tout de suite, personne n’a à valider.</small></span>
      </div>
      {cibles.map((c) => (
        <button key={c.groupe.id} type="button" className="option-pari" aria-pressed={voulus.includes(c.groupe.id)} onClick={() => onBasculer(c.groupe.id)}>
          <span className="coche" aria-hidden="true">{voulus.includes(c.groupe.id) ? '✓' : '+'}</span>
          <span className="ligne__libelle">{c.groupe.nom}<small>{aBattre(c)}</small></span>
        </button>
      ))}
    </Question>
  )
}
