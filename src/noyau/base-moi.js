// Accès base : tout ce que j'ai fait, dans tous les groupes dont je suis membre (la base ne montre que ceux-là), et l'espace d'un pote dans un groupe.
import { supabase } from './supabase.js'

const TOUT = 1000
const MATCH = 'id, discipline_id, joue_le, camps (numero, rang, score, camp_joueurs (joueur_id))'
const MARQUE = 'id, discipline_id, joueur_id, valeur, realise_le, statut, preuve_chemin, preuve_par'

/** Mes joueurs et ceux de mes groupes, leurs jeux et records, mes performances, les matchs confirmés. */
export async function chargerMoi(userId) {
  const [joueurs, disciplines, resultats] = await Promise.all([
    supabase.from('v_joueurs').select('id, groupe_id, user_id, nom, invite'),
    supabase.from('disciplines').select('id, groupe_id, nom, mode, unite, sens, categorie, suffixe'),
    supabase.from('resultats').select(MATCH)
      .eq('statut', 'confirme').order('joue_le', { ascending: false }).limit(TOUT),
  ])
  const erreur = joueurs.error ?? disciplines.error ?? resultats.error
  if (erreur) return { erreur }
  const miens = joueurs.data.filter((j) => j.user_id === userId).map((j) => j.id)
  const perfs = miens.length
    ? await supabase.from('performances').select(MARQUE)
      .in('joueur_id', miens).neq('statut', 'annule').order('realise_le', { ascending: false }).limit(TOUT)
    : { data: [] }
  return { joueurs: joueurs.data, disciplines: disciplines.data, resultats: resultats.data, performances: perfs.data ?? [], erreur: perfs.error ?? null }
}

/** Les matchs confirmés d'un groupe et les marques d'un de ses joueurs, dans ce groupe seulement. */
export async function chargerPote(groupeId, joueurId) {
  const [resultats, perfs] = await Promise.all([
    supabase.from('resultats').select(MATCH).eq('groupe_id', groupeId).eq('statut', 'confirme').order('joue_le', { ascending: false }).limit(TOUT),
    supabase.from('performances').select(MARQUE).eq('joueur_id', joueurId).neq('statut', 'annule').order('realise_le', { ascending: false }).limit(TOUT),
  ])
  return { resultats: resultats.data ?? [], performances: perfs.data ?? [], erreur: resultats.error ?? perfs.error }
}
