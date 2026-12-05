// Accès base : résultats, confirmation, Elo et classements.
import { supabase } from './supabase.js'

const rpc = async (nom, args) => {
  const { data, error } = await supabase.rpc(nom, args)
  return { data, erreur: error }
}

/** 50 derniers résultats non annulés du groupe, avec camps et variations Elo. */
export async function chargerResultats(groupeId) {
  const { data, error } = await supabase.from('resultats')
    .select('id, discipline_id, statut, saisi_par, saisi_le, joue_le, motif, version, camps (numero, rang, score, camp_joueurs (joueur_id))')
    .eq('groupe_id', groupeId).neq('statut', 'annule').order('joue_le', { ascending: false }).limit(50)
  if (error) return { resultats: [], variations: [], erreur: error }
  const ids = data.filter((r) => r.statut === 'confirme').map((r) => r.id)
  if (ids.length === 0) return { resultats: data, variations: [], erreur: null }
  const v = await supabase.from('elo_variations').select('resultat_id, joueur_id, delta').in('resultat_id', ids)
  return { resultats: data, variations: v.data ?? [], erreur: v.error }
}

/** Classements Elo par discipline et général de la saison en cours. */
export async function chargerClassements(groupeId) {
  const [elo, saison] = await Promise.all([
    supabase.from('v_classements').select('discipline_id, joueur_id, nom, actif, valeur, nb, dernier_delta').eq('groupe_id', groupeId),
    supabase.from('v_saison').select('joueur_id, nom, actif, total, nb, classe').eq('groupe_id', groupeId),
  ])
  return { elo: elo.data ?? [], saison: saison.data ?? [], erreur: elo.error ?? saison.error }
}

export const saisirResultat = (groupeId, disciplineId, camps) =>
  rpc('saisir_resultat', { p_groupe: groupeId, p_discipline: disciplineId, p_camps: camps })
export const confirmerResultat = (id) => rpc('confirmer_resultat', { p_resultat: id })
export const contesterResultat = (id, motif) => rpc('contester_resultat', { p_resultat: id, p_motif: motif })
export const corrigerResultat = (id, camps, disciplineId) =>
  rpc('corriger_resultat', { p_resultat: id, p_camps: camps, p_discipline: disciplineId })
export const annulerResultat = (id) => rpc('annuler_resultat', { p_resultat: id })

/** Soirée ouverte (ou dernière terminée) et son bilan. */
export async function chargerSoiree(groupeId) {
  const { data, error } = await supabase.from('soirees').select('id, nom, debut, fin')
    .eq('groupe_id', groupeId).order('debut', { ascending: false }).limit(1)
  const soiree = data?.[0] ?? null
  if (error || !soiree) return { soiree: null, bilan: [], erreur: error }
  const b = await supabase.from('v_bilan_soiree').select('joueur_id, nom, matchs, victoires, total').eq('soiree_id', soiree.id)
  return { soiree, bilan: b.data ?? [], erreur: b.error }
}

export const ouvrirSoiree = (groupeId, nom) => rpc('ouvrir_soiree', { p_groupe: groupeId, p_nom: nom })
export const fermerSoiree = (id) => rpc('fermer_soiree', { p_soiree: id })
