// Accès base : objectifs perso de l'année. L'avancement est calculé en base (v_objectifs_perso).
import { rpc, supabase } from './supabase.js'

/** Les miens, et ceux que mes groupes partagent. groupes : ceux que j'ai le droit de voir. */
export async function chargerAnnuels() {
  const { data, error } = await supabase.from('v_objectifs_perso')
    .select('id, user_id, annee, genre, nom, cible, unite, sens, suffixe, cree_le, depart, actuel, atteint_le, groupes').order('cree_le')
  return { annuels: data ?? [], erreur: error }
}

/** groupeId : le groupe qui le verra, ou null. */
export const creerAnnuel = ({ annee, genre, nom, cible, unite, sens, suffixe }, groupeId) => rpc('creer_objectif_perso', {
  p_annee: annee, p_genre: genre, p_nom: nom, p_cible: cible, p_unite: unite, p_sens: sens, p_suffixe: suffixe || null, p_groupe: groupeId,
})
export const partagerAnnuel = (id, groupeId, partage) => rpc('partager_objectif_perso', { p_objectif: id, p_groupe: groupeId, p_partage: partage })
export const avancerAnnuel = (id, quantite) => rpc('avancer_objectif_perso', { p_objectif: id, p_quantite: quantite })
export const annulerAvancee = (id) => rpc('annuler_avancee', { p_objectif: id })
export const supprimerAnnuel = (id) => rpc('supprimer_objectif_perso', { p_objectif: id })
