// Les titres : un par jeu, gagné comme une ceinture. La base dit qui le tient (fonction titres, 20_ambiance.sql). Pur et testé.
import { campsDe } from '../resultats/regles.js'

export const nomTitre = (titre) => (titre.joueurs.length > 1 ? 'Co-champions du monde' : 'Champion du monde')
export const titreDuJeu = (titres, disciplineId) => titres.find((t) => t.discipline_id === disciplineId) ?? null
/** Le titre gagné dans ce match et pas encore perdu. */
export const titreDuMatch = (titres, resultatId) => titres.find((t) => t.resultat_id === resultatId) ?? null
export const titresDe = (titres, joueurId) => titres.filter((t) => t.joueurs.includes(joueurId))

/** Les matchs où le titre d'un jeu a été pris à quelqu'un : [{ id, joueurs }], joueurs étant les nouveaux champions. resultats : tous jeux mêlés. Même règle que titres_calcul (32_chambrage.sql) : il ne se joue que si un tenant est là, et une égalité générale le défend. */
export function titresPris(resultats) {
  const tenants = new Map()
  const pris = []
  for (const r of [...resultats].sort((x, y) => new Date(x.joue_le) - new Date(y.joue_le) || new Date(x.saisi_le) - new Date(y.saisi_le))) {
    const camps = campsDe(r)
    const tous = camps.flatMap((c) => c.joueurs)
    const premiers = camps.filter((c) => c.rang === 1).flatMap((c) => c.joueurs)
    const avant = tenants.get(r.discipline_id)
    if (avant && (!avant.some((id) => tous.includes(id)) || tous.length === premiers.length)) continue
    tenants.set(r.discipline_id, premiers)
    const perdu = avant?.some((id) => !premiers.includes(id))
    if (perdu) pris.push({ id: r.id, joueurs: premiers.filter((id) => !avant.includes(id)) })
  }
  return pris
}

/** « depuis le 31 déc., défendu 2 fois » */
export const depuisQuand = (titre, date) => `depuis le ${date}${titre.defenses ? `, défendu ${titre.defenses} fois` : ''}`
