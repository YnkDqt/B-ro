// Accès base : performances, preuves (bucket privé « preuves ») et Mur des records.
import { rpc, supabase } from './supabase.js'

const BUCKET = 'preuves'
/** Envoie une preuve déjà réduite. Chemin : <groupe>/<identifiant>.jpg */
export async function envoyerPreuve(groupeId, blob) {
  const chemin = `${groupeId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, blob, { contentType: 'image/jpeg' })
  return { chemin: error ? null : chemin, erreur: error }
}

export async function effacerFichierPreuve(chemin) {
  const { error } = await supabase.storage.from(BUCKET).remove([chemin])
  return { erreur: error }
}

/** Copie une de mes preuves dans le dossier d'un autre groupe, où elle vit ensuite à part. */
export async function copierPreuve(chemin, groupeId) {
  const { data, error } = await supabase.storage.from(BUCKET).download(chemin)
  return error ? { chemin: null, erreur: error } : envoyerPreuve(groupeId, data)
}

/** Adresse temporaire (10 minutes) pour afficher une preuve. */
export async function adressePreuve(chemin) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(chemin, 600)
  return { url: data?.signedUrl ?? null, erreur: error }
}

/** Les marques du groupe (les 50 dernières ; tout : les 1000 dernières), l'historique des records et les champions. */
export async function chargerPerformances(groupeId, tout = false) {
  const [perfs, historique, champions] = await Promise.all([
    supabase.from('performances')
      .select('id, discipline_id, joueur_id, valeur, distance_km, denivele_m, duree_s, realise_le, saisi_par, saisi_le, statut, motif, conteste_par, perso, auto, preuve_chemin, preuve_par, confirme_par')
      .eq('groupe_id', groupeId).neq('statut', 'annule').order('saisi_le', { ascending: false }).limit(tout ? 1000 : 50),
    supabase.from('v_records_historique').select('id, discipline_id, joueur_id, nom, valeur, distance_km, denivele_m, duree_s, unite, realise_le, saisi_le, en_cours')
      .eq('groupe_id', groupeId).order('saisi_le', { ascending: false }),
    supabase.from('v_champions').select('saison, joueur_id, nom, total').eq('groupe_id', groupeId).order('saison', { ascending: false }),
  ])
  return {
    performances: perfs.data ?? [], historique: historique.data ?? [], champions: champions.data ?? [],
    erreur: perfs.error ?? historique.error ?? champions.error,
  }
}

/** Mes photos, records et parties (pour les effacer avant la suppression de compte). */
export async function cheminsDeMesPhotos(userId) {
  const [preuves, parties, notes] = await Promise.all([
    supabase.from('performances').select('preuve_chemin').eq('preuve_par', userId),
    supabase.from('resultats').select('photo_chemin').eq('photo_par', userId),
    supabase.from('notes_partie').select('photo_chemin').eq('auteur', userId),
  ])
  return [...(preuves.data ?? []).map((p) => p.preuve_chemin), ...[...(parties.data ?? []), ...(notes.data ?? [])].map((r) => r.photo_chemin)].filter(Boolean)
}

/** marque : { valeur }, et { distance_km, denivele_m, duree_s } pour un trail. */
export const saisirPerformance = (groupeId, disciplineId, joueurId, marque, realiseLe, preuve) => rpc('saisir_performance', {
  p_groupe: groupeId, p_discipline: disciplineId, p_joueur: joueurId, p_valeur: marque.valeur, p_realise_le: realiseLe, p_preuve: preuve,
  p_distance: marque.distance_km ?? null, p_denivele: marque.denivele_m ?? null, p_duree: marque.duree_s ?? null,
})
export const ajouterPreuve = (id, chemin) => rpc('ajouter_preuve', { p_perf: id, p_chemin: chemin })
export const retirerPreuve = (id) => rpc('retirer_preuve', { p_perf: id })
export const confirmerPerformance = (id) => rpc('confirmer_performance', { p_perf: id })
/** Une de mes marques refusées : je la garde dans mes records, le groupe ne la voit plus. */
export const garderPourMoi = (id) => rpc('garder_pour_moi', { p_perf: id })
export const daterPerformance = (id, date) => rpc('dater_performance', { p_perf: id, p_realise_le: date })
export const contesterPerformance = (id, motif) => rpc('contester_performance', { p_perf: id, p_motif: motif })
export const annulerPerformance = (id) => rpc('annuler_performance', { p_perf: id })
