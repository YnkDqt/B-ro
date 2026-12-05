// Mise en forme des classements pour Tableau. Pur et testé.
import { texteDelta } from './elo.js'

export const lignesElo = (elo, disciplineId) => elo.filter((e) => e.discipline_id === disciplineId)
  .sort((a, b) => b.valeur - a.valeur)
  .map((e) => ({ joueur_id: e.joueur_id, nom: e.nom, actif: e.actif, petit: Number(e.dernier_delta ?? 0), valeur: Math.round(e.valeur) }))

export const lignesSaison = (saison, classes) => saison.filter((s) => s.classe === classes)
  .sort((a, b) => b.total - a.total)
  .map((s) => ({ joueur_id: s.joueur_id, nom: s.nom, actif: s.actif, valeur: texteDelta(Number(s.total)) }))
