// Accès base : les années passées d'un jeu, avec ou sans classement complet.
import { rpc, supabase } from './supabase.js'

export async function chargerAnnees(groupeId) {
  const { data, error } = await supabase.from('annees_jeu').select('id, discipline_id, nom, places, cree_par').eq('groupe_id', groupeId).order('nom', { ascending: false })
  return { annees: data ?? [], erreur: error }
}
/** id null : en ajouter une. places : [{ joueur, rang }], rang null quand on ne sait plus. */
export const enregistrerAnnee = (jeuId, id, nom, places) => rpc('enregistrer_annee', { p_discipline: jeuId, p_annee: id, p_nom: nom, p_places: places })
export const supprimerAnnee = (id) => rpc('supprimer_annee', { p_annee: id })
