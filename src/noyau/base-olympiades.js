// Accès base : olympiades et leurs épreuves.
import { CHAMPS_RESULTAT } from './base-resultats.js'
import { rpc, supabase } from './supabase.js'

const RECENTES = 20

/** Les dernières olympiades du groupe, chacune avec ses épreuves et leur match. */
export async function chargerOlympiades(groupeId) {
  const { data, error } = await supabase.from('olympiades')
    .select(`id, nom, debut, fin, participants, equipes, cree_par, cree_le, close_le, epreuves (id, nom, note, discipline_id, genre, compte_double, animateur, ordre, classement, resultats (${CHAMPS_RESULTAT}))`)
    .eq('groupe_id', groupeId).order('debut', { ascending: false }).limit(RECENTES)
  const olympiades = (data ?? []).map((o) => ({ ...o, epreuves: o.epreuves.map(({ resultats, ...e }) => ({ ...e, resultat: resultats })).sort((a, b) => a.ordre - b.ordre) }))
  return { olympiades, erreur: error }
}

/** id null : en créer une. */
export const enregistrerOlympiade = (groupeId, { id, nom, debut, fin, participants, equipes }) =>
  rpc('enregistrer_olympiade', { p_groupe: groupeId, p_olympiade: id, p_nom: nom, p_debut: debut, p_fin: fin, p_participants: participants, p_equipes: equipes })
export const cloreOlympiade = (id, close) => rpc('clore_olympiade', { p_olympiade: id, p_close: close })
export const supprimerOlympiade = (id) => rpc('supprimer_olympiade', { p_olympiade: id })

/** id null : en ajouter une à la fin. disciplineId null : épreuve inventée. */
export const enregistrerEpreuve = (olympiadeId, { id, nom, note, disciplineId, genre, double, animateur }) =>
  rpc('enregistrer_epreuve', { p_olympiade: olympiadeId, p_epreuve: id, p_nom: nom, p_note: note, p_discipline: disciplineId, p_genre: genre, p_double: double, p_animateur: animateur })
export const deplacerEpreuve = (id, sens) => rpc('deplacer_epreuve', { p_epreuve: id, p_sens: sens })
export const retirerEpreuve = (id) => rpc('retirer_epreuve', { p_epreuve: id })
/** camps null : effacer le classement d'une épreuve inventée. */
export const noterEpreuve = (id, camps) => rpc('noter_epreuve', { p_epreuve: id, p_camps: camps })
