// Accès base : résultats, confirmation, Elo et classements.
import { rpc, supabase } from './supabase.js'

export const RECENTS = 50
const TOUT = 1000
export const CHAMPS_RESULTAT = 'id, discipline_id, statut, saisi_par, saisi_le, joue_le, motif, conteste_par, auto, photo_chemin, photo_par, enjeu, camps (numero, rang, score, camp_joueurs (joueur_id))'

/** Un seul match, pour l'ouvrir quand il est trop ancien pour être déjà chargé ; null s'il n'est plus là. */
export async function chargerResultat(id) {
  const { data, error } = await supabase.from('resultats').select(CHAMPS_RESULTAT).eq('id', id).neq('statut', 'annule').maybeSingle()
  return { resultat: data, erreur: error }
}

/** Derniers résultats non annulés du groupe, avec camps et variations Elo. tout : les 1000 derniers, pour chercher dans le journal. */
export async function chargerResultats(groupeId, tout = false) {
  const { data, error } = await supabase.from('resultats')
    .select(CHAMPS_RESULTAT)
    .eq('groupe_id', groupeId).neq('statut', 'annule').order('joue_le', { ascending: false }).limit(tout ? TOUT : RECENTS)
  if (error) return { resultats: [], variations: [], erreur: error }
  const ids = data.filter((r) => r.statut === 'confirme').map((r) => r.id)
  if (ids.length === 0) return { resultats: data, variations: [], erreur: null }
  const lire = supabase.from('elo_variations').select('resultat_id, joueur_id, delta')
  const v = await (tout ? lire.eq('groupe_id', groupeId).order('joue_le', { ascending: false }).limit(TOUT) : lire.in('resultat_id', ids))
  return { resultats: data, variations: v.data ?? [], erreur: v.error }
}

/** Classements Elo par jeu, général de la saison en cours, face-à-face, et points gagnés match par match depuis debut (les 1000 derniers). */
export async function chargerClassements(groupeId, debut) {
  const [elo, saison, duels, deltas] = await Promise.all([
    supabase.from('v_classements').select('discipline_id, joueur_id, nom, actif, valeur, nb').eq('groupe_id', groupeId),
    supabase.from('v_saison').select('joueur_id, nom, actif, total, nb, classe, bonus').eq('groupe_id', groupeId),
    supabase.from('v_duels').select('joueur_id, adversaire_id, gagnes, perdus, nb, dernier').eq('groupe_id', groupeId),
    supabase.from('elo_variations').select('joueur_id, delta, joue_le').eq('groupe_id', groupeId).gte('joue_le', debut).order('joue_le', { ascending: false }).limit(1000),
  ])
  return { elo: elo.data ?? [], saison: saison.data ?? [], duels: duels.data ?? [], deltas: deltas.data ?? [], erreur: elo.error ?? saison.error ?? duels.error ?? deltas.error }
}

/** Matchs confirmés joués cette année-là. */
export async function chargerMatchsAnnee(groupeId, annee) {
  const { data, error } = await supabase.from('resultats').select('id, discipline_id, joue_le, camps (numero, rang, score, camp_joueurs (joueur_id))')
    .eq('groupe_id', groupeId).eq('statut', 'confirme').gte('joue_le', new Date(annee, 0, 1).toISOString()).lt('joue_le', new Date(annee + 1, 0, 1).toISOString())
    .order('joue_le', { ascending: false }).limit(1000)
  return { matchs: data ?? [], erreur: error }
}

/** joueLe : date d'une partie passée, ou null pour maintenant. */
export const saisirResultat = (groupeId, disciplineId, camps, joueLe = null) =>
  rpc('saisir_resultat', { p_groupe: groupeId, p_discipline: disciplineId, p_camps: camps, p_joue_le: joueLe })
export const confirmerResultat = (id) => rpc('confirmer_resultat', { p_resultat: id })
export const contesterResultat = (id, motif) => rpc('contester_resultat', { p_resultat: id, p_motif: motif })
/** joueLe : nouvelle date, ou null pour la garder. */
export const corrigerResultat = (id, camps, disciplineId, joueLe) =>
  rpc('corriger_resultat', { p_resultat: id, p_camps: camps, p_discipline: disciplineId, p_joue_le: joueLe })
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
