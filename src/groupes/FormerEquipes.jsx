import { melanger } from '../parties/tirage.js'
import { Btn, Choix, Field } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'

const NOMBRES = [0, 2, 3, 4, 5, 6]
const numeroter = (nb, avant) => Array.from({ length: nb }, (_, i) => avant[i] ?? { nom: `Équipe ${i + 1}`, joueurs: [] })

/** Combien d'équipes, qui est où, et leur nom ; tirage au sort possible. equipes : [{ nom, joueurs }], vide : chacun pour soi. */
export function FormerEquipes({ joueurs, equipes, sans, onChange }) {
  const changer = (i, champs) => onChange(equipes.map((e, k) => (k === i ? { ...e, ...champs } : e)))
  const rejoindre = (i) => (id) => changer(i, { joueurs: equipes[i].joueurs.includes(id) ? equipes[i].joueurs.filter((x) => x !== id) : [...equipes[i].joueurs, id] })
  const tirer = () => { const ordre = melanger(joueurs.map((j) => j.id)); onChange(equipes.map((e, i) => ({ ...e, joueurs: ordre.filter((_, k) => k % equipes.length === i) }))) }
  const seuls = joueurs.filter((j) => !equipes.some((e) => e.joueurs.includes(j.id))).length
  return (
    <>
      <Choix libelle="Nombre d’équipes" options={NOMBRES.map((n) => ({ id: n, nom: n ? String(n) : sans }))} valeur={equipes.length} onChange={(n) => onChange(numeroter(n, equipes))} />
      {equipes.length > 0 && <Btn onClick={tirer}>Tirer les équipes au sort</Btn>}
      {equipes.map((e, i) => (
        <div key={i} className="equipe" style={styleJoueur(joueurs.find((j) => j.id === e.joueurs[0]))}>
          <Field libelle={`Nom de l’équipe ${i + 1}`} maxLength={30} value={e.nom} onChange={(x) => changer(i, { nom: x.target.value })} />
          <Puces joueurs={joueurs} choisis={e.joueurs} pris={equipes.flatMap((x, k) => (k === i ? [] : x.joueurs))} libelle={`Membres de l’équipe ${i + 1}`} onChoix={rejoindre(i)} />
        </div>
      ))}
      {equipes.length > 0 && seuls > 0 && <p className="discret">{seuls} {seuls > 1 ? 'personnes ne sont' : 'personne n’est'} dans aucune équipe.</p>}
    </>
  )
}
