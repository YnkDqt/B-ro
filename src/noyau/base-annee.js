// Accès base : objectifs perso de l'année. L'avancement est calculé en base (v_objectifs_perso).
import { rpc, supabase } from './supabase.js'

/** annuels : les miens, et ceux que mes groupes partagent (groupes : ceux que j'ai le droit de voir) ; avancees : mes derniers ajouts ; mots : ceux laissés dans ce groupe. */
export async function chargerAnnuels(groupeId) {
  const [annuels, avancees, mots] = await Promise.all([
    supabase.from('v_objectifs_perso')
    .select('id, user_id, annee, genre, nom, cible, unite, sens, suffixe, cree_le, depart, actuel, atteint_le, groupes').order('cree_le'),
    supabase.from('objectifs_perso_avancees').select('objectif_id, le').order('le', { ascending: false }).limit(200),
    supabase.from('mots').select('id, objectif_id, resultat_id, performance_id, auteur, texte, cree_le').eq('groupe_id', groupeId).order('cree_le', { ascending: false }).limit(300),
  ])
  return { annuels: annuels.data ?? [], avancees: avancees.data ?? [], mots: mots.data ?? [], erreur: annuels.error ?? avancees.error ?? mots.error }
}

/** Étapes de l'avancement, dans l'ordre : [{ le, valeur }]. */
export async function chargerCourbe(id) {
  const { data, erreur } = await rpc('courbe_objectif', { p_objectif: id })
  return { etapes: data ?? [], erreur }
}

/** groupeId : le groupe qui le verra, ou null. */
export const creerAnnuel = ({ annee, genre, nom, cible, unite, sens, suffixe }, groupeId) => rpc('creer_objectif_perso', {
  p_annee: annee, p_genre: genre, p_nom: nom, p_cible: cible, p_unite: unite, p_sens: sens, p_suffixe: suffixe || null, p_groupe: groupeId,
})
export const partagerAnnuel = (id, groupeId, partage) => rpc('partager_objectif_perso', { p_objectif: id, p_groupe: groupeId, p_partage: partage })
export const avancerAnnuel = (id, quantite) => rpc('avancer_objectif_perso', { p_objectif: id, p_quantite: quantite })
export const annulerAvancee = (id) => rpc('annuler_avancee', { p_objectif: id })
export const supprimerAnnuel = (id) => rpc('supprimer_objectif_perso', { p_objectif: id })
export const ecrireMot = (id, groupeId, texte) => rpc('ecrire_mot', { p_objectif: id, p_groupe: groupeId, p_texte: texte })
/** genre : 'match' ou 'marque'. */
export const chambrer = (genre, id, texte) => rpc('chambrer', { p_genre: genre, p_id: id, p_texte: texte })
export const effacerMot = (id) => rpc('effacer_mot', { p_mot: id })
