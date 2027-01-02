// Accès base centralisé : toutes les requêtes Supabase de l'app passent par ici.
import { supabase } from './supabase.js'

/** Code Postgres « relation inexistante » et équivalent PostgREST. */
function tableAbsente(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

/**
 * Fichiers SQL enregistrés en base.
 * @returns {Promise<{ fichiers: string[] | null, erreur: object | null }>} fichiers null si la table manque
 */
export async function lireMigrationsAppliquees() {
  const { data, error } = await supabase.from('migrations_appliquees').select('fichier')
  if (tableAbsente(error)) return { fichiers: null, erreur: null }
  if (error) return { fichiers: null, erreur: error }
  return { fichiers: data.map((l) => l.fichier), erreur: null }
}

/** Profil de la personne connectée, ou null s'il n'existe pas (SQL 02 non exécuté). */
export async function lireMonProfil(userId) {
  const { data, error } = await supabase.from('profils').select('id, pseudo, avatar_chemin, groupe_courant').eq('id', userId).maybeSingle()
  if (tableAbsente(error)) return { profil: null, erreur: null }
  return { profil: data, erreur: error }
}

export async function enregistrerPseudo(userId, pseudo) {
  const { data, error } = await supabase.from('profils').update({ pseudo }).eq('id', userId).select('id, pseudo, avatar_chemin, groupe_courant').single()
  return { profil: data, erreur: error }
}

export async function supprimerMonCompte() {
  const { error } = await supabase.rpc('supprimer_mon_compte')
  return { erreur: error }
}

/** Ce qui attend ma réponse dans le groupe (null si SQL 09 absent). */
export async function chargerActions(groupeId) {
  const { data, error } = await supabase.rpc('mes_actions', { p_groupe: groupeId })
  return { actions: error ? null : data, erreur: error }
}

/** Toutes mes données lisibles, en JSON (droit d'accès). */
export async function exporterMesDonnees() {
  const { data: { session } } = await supabase.auth.getSession()
  const [groupes, annuels, seances, mots] = await Promise.all([
    supabase.rpc('exporter_mes_donnees'),
    supabase.from('v_objectifs_perso').select('annee, genre, nom, cible, unite, sens, suffixe, cree_le, actuel, atteint_le').eq('user_id', session?.user.id),
    supabase.from('entrainements').select('genre, fleches, touches, volee, score, fini_le').order('fini_le'),
    supabase.from('mots').select('objectif_id, resultat_id, performance_id, texte, cree_le').eq('auteur', session?.user.id),
  ])
  return { donnees: groupes.data && { ...groupes.data, objectifs_perso: annuels.data ?? [], entrainements: seances.data ?? [], mots_ecrits: mots.data ?? [] }, erreur: groupes.error ?? annuels.error ?? seances.error ?? mots.error }
}
