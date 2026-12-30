// Accès base : objectifs maison (points ajoutés à la saison). Qui les a atteints est calculé en base.
import { rpc, supabase } from './supabase.js'

/** Objectifs non retirés, et points gagnés avec eux cette saison. */
export async function chargerObjectifs(groupeId, debutSaison) {
  const [objectifs, atteints] = await Promise.all([
    supabase.from('objectifs').select('id, discipline_id, seuil, points, propose_par, accepte_le').eq('groupe_id', groupeId)
      .is('retire_le', null).order('points', { ascending: false }),
    supabase.from('v_objectifs_atteints').select('objectif_id, joueur_id, points, realise_le').eq('groupe_id', groupeId).gte('saison', debutSaison),
  ])
  return { objectifs: objectifs.data ?? [], atteints: atteints.data ?? [], erreur: objectifs.error ?? atteints.error }
}

export const proposerObjectif = (groupeId, disciplineId, seuil, points) =>
  rpc('proposer_objectif', { p_groupe: groupeId, p_discipline: disciplineId, p_seuil: seuil, p_points: points })
export const accepterObjectif = (id) => rpc('accepter_objectif', { p_objectif: id })
export const retirerObjectif = (id) => rpc('retirer_objectif', { p_objectif: id })
