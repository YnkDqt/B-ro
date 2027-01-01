// Accès base : concours avec un animateur. Questions et réponses passent par lire_concours, qui ne rend que ce qu'on a le droit de voir.
import { rpc, supabase } from './supabase.js'

const RECENTS = 30

/** Les derniers concours du groupe, sans leurs questions. */
export async function chargerConcours(groupeId) {
  const { data, error } = await supabase.from('concours')
    .select('id, nom, statut, ecrit, anime_par, epreuve_id, resultat_id, cree_le, fini_le, concours_camps (id, nom, joueurs)')
    .eq('groupe_id', groupeId).order('cree_le', { ascending: false }).limit(RECENTS)
  return { concours: (data ?? []).map(({ concours_camps: camps, ...c }) => ({ ...c, camps })), erreur: error }
}

export const lireConcours = (id) => rpc('lire_concours', { p_concours: id })
/** id null : en créer un. disciplineId et epreuveId null : une simple activité. camps : [{ id?, nom, joueurs }]. */
export const enregistrerConcours = (groupeId, { id, disciplineId, epreuveId, nom, ecrit, camps }) =>
  rpc('enregistrer_concours', { p_groupe: groupeId, p_concours: id, p_discipline: disciplineId, p_epreuve: epreuveId, p_nom: nom, p_ecrit: ecrit, p_camps: camps })
export const ajouterQuestions = (id, questions) => rpc('ajouter_questions', { p_concours: id, p_questions: questions })
export const changerQuestion = (id, { texte, reponse, points }) => rpc('changer_question', { p_question: id, p_texte: texte, p_reponse: reponse, p_points: points })
export const deplacerQuestion = (id, sens) => rpc('deplacer_question', { p_question: id, p_sens: sens })
export const retirerQuestion = (id) => rpc('retirer_question', { p_question: id })
/** etat : ouverte, fermee, revelee. */
export const passerQuestions = (id, questions, etat) => rpc('passer_questions', { p_concours: id, p_questions: questions, p_etat: etat })
/** points : { camp: points }. */
export const noterReponses = (questionId, points) => rpc('noter_reponses', { p_question: questionId, p_points: points })
export const repondre = (questionId, campId, texte) => rpc('repondre', { p_question: questionId, p_camp: campId, p_texte: texte })
export const terminerConcours = (id) => rpc('terminer_concours', { p_concours: id })
export const supprimerConcours = (id) => rpc('supprimer_concours', { p_concours: id })
