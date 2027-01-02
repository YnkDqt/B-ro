// Accès base : tournois, leurs matchs, et mots ou photos laissés sur une partie en pause.
import { CHAMPS_RESULTAT, saisirResultat } from './base-resultats.js'
import { effacerFichierPreuve } from './base-records.js'
import { rpc, supabase } from './supabase.js'

const RECENTS = 30

/** Les derniers tournois du groupe, chacun avec ses résultats. */
export async function chargerTournois(groupeId) {
  const { data, error } = await supabase.from('tournois').select(`id, discipline_id, formule, camps, cree_par, cree_le, resultats (tournoi_match, ${CHAMPS_RESULTAT})`)
    .eq('groupe_id', groupeId).order('cree_le', { ascending: false }).limit(RECENTS)
  return { tournois: data ?? [], erreur: error }
}

export const creerTournoi = (groupeId, disciplineId, formule, camps) => rpc('creer_tournoi', { p_groupe: groupeId, p_discipline: disciplineId, p_formule: formule, p_camps: camps })
export const supprimerTournoi = (id) => rpc('supprimer_tournoi', { p_tournoi: id })

/** Note le score d'un match du tournoi, et le range à sa place. */
export async function noterMatchTournoi(groupeId, tournoi, match, camps) {
  const { data, erreur } = await saisirResultat(groupeId, tournoi.discipline_id, camps)
  return erreur ? { erreur } : rpc('lier_tournoi', { p_resultat: data, p_tournoi: tournoi.id, p_match: match })
}

export async function chargerNotes(partieId) {
  const { data, error } = await supabase.from('notes_partie').select('id, auteur, texte, photo_chemin, cree_le').eq('partie_id', partieId).order('cree_le', { ascending: false })
  return { notes: data ?? [], erreur: error }
}
export const noterPartie = (partieId, texte, photo) => rpc('noter_partie', { p_partie: partieId, p_texte: texte, p_photo: photo })

/** Retire ma note, et sa photo. */
export async function retirerNote(note) {
  if (note.photo_chemin) {
    const { erreur } = await effacerFichierPreuve(note.photo_chemin)
    if (erreur) return { erreur }
  }
  return rpc('retirer_note', { p_note: note.id })
}
