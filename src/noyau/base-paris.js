// Accès base : paris, mises, défis à distance et gages. Les états et les gages dus sont calculés en base.
import { rpc, supabase } from './supabase.js'

export async function chargerParisDefis(groupeId) {
  const [paris, defis, gages] = await Promise.all([
    supabase.from('paris').select('id, question, options, gage, cree_par, cree_le, ferme_le, verdict_le, statut, gagnante, resolu_par, entre, debut')
      .eq('groupe_id', groupeId).neq('statut', 'annule').order('statut').order('cree_le', { ascending: false }).limit(200), // les paris à trancher d'abord (a_confirmer, ouvert, resolu)
    supabase.from('v_defis').select('id, discipline_id, auteur_id, cible_id, valeur, message, gage, limite, cree_le, etat, debiteur_id')
      .eq('groupe_id', groupeId).not('etat', 'in', '(annule,refuse)').order('cree_le', { ascending: false }).limit(100),
    supabase.from('v_gages').select('source, source_id, joueur_id, gage, sujet, honore, le')
      .eq('groupe_id', groupeId).order('le', { ascending: false }).limit(60),
  ])
  const ids = (paris.data ?? []).map((p) => p.id)
  const mises = ids.length
    ? await supabase.from('mises').select('pari_id, joueur_id, choix').in('pari_id', ids)
    : { data: [], error: null }
  return {
    paris: (paris.data ?? []).sort((a, b) => (a.cree_le < b.cree_le ? 1 : -1)), mises: mises.data ?? [], defis: defis.data ?? [], gages: gages.data ?? [],
    erreur: paris.error ?? defis.error ?? gages.error ?? mises.error,
  }
}

/** entre : joueurs concernés, ou null pour tout le groupe. mises : { joueur: numéro de réponse }, la mienne et celles des potes sans compte. debut : jour « 2021-03-14 » s'il a commencé avant, sinon null. */
export const creerPari = (groupeId, { question, options, verdictLe, gage, entre, mises, debut }) =>
  rpc('creer_pari', { p_groupe: groupeId, p_question: question, p_options: options, p_ferme_le: verdictLe, p_gage: gage || null, p_entre: entre, p_mises: mises, p_debut: debut })
export const miser = (pariId, choix) => rpc('miser', { p_pari: pariId, p_choix: choix })
export const resoudrePari = (pariId, gagnante) => rpc('resoudre_pari', { p_pari: pariId, p_gagnante: gagnante })
export const confirmerPari = (pariId) => rpc('confirmer_pari', { p_pari: pariId })
export const contesterPari = (pariId) => rpc('contester_pari', { p_pari: pariId })
export const annulerPari = (pariId) => rpc('annuler_pari', { p_pari: pariId })

export const lancerDefi = (groupeId, { disciplineId, cibleId, limite, valeur, gage }) =>
  rpc('lancer_defi', {
    p_groupe: groupeId, p_discipline: disciplineId, p_cible: cibleId, p_limite: limite,
    p_valeur: valeur ?? null, p_gage: gage || null,
  })
/** Le même défi à tous les autres, d'un coup. */
export const lancerDefiBande = (groupeId, { disciplineId, limite, valeur, gage }) =>
  rpc('lancer_defi_bande', { p_groupe: groupeId, p_discipline: disciplineId, p_limite: limite, p_valeur: valeur ?? null, p_gage: gage || null })
export const annulerDefiBande = (defiId) => rpc('annuler_defi_bande', { p_defi: defiId })
export const repondreDefi = (defiId, accepte) => rpc('repondre_defi', { p_defi: defiId, p_accepte: accepte })
export const annulerDefi = (defiId) => rpc('annuler_defi', { p_defi: defiId })
export const honorerGage = (source, id, joueurId) => rpc('honorer_gage', { p_source: source, p_id: id, p_joueur: joueurId })
