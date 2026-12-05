import { saisonDe } from '../noyau/temps.js'
import { Card } from '../ui/atomes.jsx'
import { lignesElo, lignesSaison } from './lignes.js'
import { Tableau } from './Tableau.jsx'

/** Colonne de droite du Fil sur ordinateur : Elo de la discipline du moment, général de saison. */
export function ColonneFil({ groupe, elo, saison, resultats }) {
  const derniere = resultats.find((r) => r.statut === 'confirme')?.discipline_id
  const discipline = groupe.disciplines.find((d) => d.id === derniere)
  const lignes = discipline ? lignesElo(elo, discipline.id) : []
  const general = lignesSaison(saison, true)
  if (lignes.length === 0 && general.length === 0) return null
  return (
    <aside className="fil__colonne pile">
      {lignes.length > 0 && <Card titre={`${discipline.nom} · Elo`}><Tableau lignes={lignes} limite={5} /></Card>}
      {general.length > 0 && <Card titre={`Saison ${saisonDe()}`}><Tableau lignes={general} limite={5} /></Card>}
    </aside>
  )
}
