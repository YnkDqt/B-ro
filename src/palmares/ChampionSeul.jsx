import { Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'

/** On ne connaît que le champion : qui jouait, puis qui a gagné (plusieurs en cas d'égalité). places : [{ joueur, rang }], 1 ou null. */
export function ChampionSeul({ joueurs, places, onChange }) {
  const dedans = (id) => places.some((p) => p.joueur === id)
  return (
    <>
      <Question titre="Qui jouait ?">
        <Puces joueurs={joueurs} choisis={places.map((p) => p.joueur)} libelle="Joueurs" onChoix={(id) => onChange(dedans(id) ? places.filter((p) => p.joueur !== id) : [...places, { joueur: id, rang: null }])} />
      </Question>
      {places.length > 0 && (
        <Question titre="Qui a gagné ?">
          <Puces joueurs={joueurs.filter((j) => dedans(j.id))} choisis={places.filter((p) => p.rang === 1).map((p) => p.joueur)} libelle="Champion" onChoix={(id) => onChange(places.map((p) => (p.joueur === id ? { ...p, rang: p.rang === 1 ? null : 1 } : p)))} />
        </Question>
      )}
    </>
  )
}
