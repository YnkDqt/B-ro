// Accès base : mes entraînements aux fléchettes (personne d'autre ne les voit).
import { rpc, supabase } from './supabase.js'

/** Les 200 derniers, du plus ancien au plus récent. */
export async function chargerEntrainements() {
  const { data, error } = await supabase.from('entrainements').select('id, genre, fleches, touches, volee, score, fini_le').order('fini_le', { ascending: false }).limit(1000)
  return { entrainements: (data ?? []).reverse(), erreur: error }
}

export const noterEntrainement = ({ genre, fleches, touches, volee, score }) =>
  rpc('noter_entrainement', { p_genre: genre, p_fleches: fleches, p_touches: touches, p_volee: volee, p_score: score })
export const effacerEntrainement = (id) => rpc('effacer_entrainement', { p_id: id })
