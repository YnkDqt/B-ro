// Accès base : les saisons en cours d'un jeu (Championnat des Étoiles 26/27, poker 2027…).
import { rpc, supabase } from './supabase.js'

/** Toutes les saisons du groupe ; resultat ou annee_id : le classement qui l'a finie. */
export async function chargerSaisons(groupeId) {
  const { data, error } = await supabase.from('saisons_jeu')
    .select('id, discipline_id, nom, joueurs, fin, rappel, annee_id, cree_par, cree_le, resultats (id, statut, joue_le, camps (numero, rang, score, camp_joueurs (joueur_id)))')
    .eq('groupe_id', groupeId).order('cree_le', { ascending: false })
  return { saisons: (data ?? []).map(({ resultats: resultat, ...s }) => ({ ...s, resultat })), erreur: error }
}
/** id null : en lancer une. fin : « 2027-05-31 », ou null. */
export const enregistrerSaisonJeu = (jeuId, { id, nom, joueurs, fin, rappel }) =>
  rpc('enregistrer_saison_jeu', { p_discipline: jeuId, p_saison: id, p_nom: nom, p_joueurs: joueurs, p_fin: fin, p_rappel: rappel })
/** Le classement final : camps (il compte comme un match) ou places (au palmarès, sans points). */
export const finirSaisonJeu = (id, { camps = null, joueLe = null, places = null }) =>
  rpc('finir_saison_jeu', { p_saison: id, p_camps: camps, p_joue_le: joueLe, p_places: places })
export const supprimerSaisonJeu = (id) => rpc('supprimer_saison_jeu', { p_saison: id })
