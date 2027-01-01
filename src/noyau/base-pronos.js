// Accès base : pronos foot. Les pronos passent par lire_pronos, qui cache ceux des autres jusqu'à la date limite et calcule les points.
import { rpc, supabase } from './supabase.js'

/** Toutes les saisons du groupe, passées comprises, sans les pronos. */
export async function chargerPronos(groupeId) {
  const { data, error } = await supabase.from('pronos_saisons').select('id, nom, joueurs, limite, palmares, cree_par, cree_le, fini_le').eq('groupe_id', groupeId).order('nom', { ascending: false })
  return { pronos: data ?? [], erreur: error }
}

export const lirePronos = (id) => rpc('lire_pronos', { p_saison: id })
/** id null : lancer une saison. limite : date ISO. championnats : [{ id?, nom, equipes }]. */
export const enregistrerSaison = (groupeId, { id, nom, joueurs, limite, championnats }) =>
  rpc('enregistrer_saison_pronos', { p_groupe: groupeId, p_saison: id, p_nom: nom, p_joueurs: joueurs, p_limite: limite, p_championnats: championnats })
export const enregistrerProno = (championnatId, joueurId, { haut, bas, visions, cracks }) =>
  rpc('enregistrer_prono', { p_championnat: championnatId, p_joueur: joueurId, p_haut: haut, p_bas: bas, p_visions: visions, p_cracks: cracks })
export const noterChampionnat = (id, reel) => rpc('noter_championnat', { p_championnat: id, p_reel: reel })
/** verdicts : { joueur: { v0: true, c1: null } }, null efface. */
export const jugerPronos = (id, verdicts) => rpc('juger_pronos', { p_championnat: id, p_verdicts: verdicts })
/** fini false : rouvrir pour corriger. */
export const finirPronos = (id, fini) => rpc('finir_pronos', { p_saison: id, p_fini: fini })
/** Une année passée. id null : l'ajouter. palmares : [{ joueur, titres, points }]. */
export const enregistrerPalmares = (groupeId, id, nom, palmares) => rpc('enregistrer_palmares', { p_groupe: groupeId, p_saison: id, p_nom: nom, p_palmares: palmares })
export const supprimerPronos = (id) => rpc('supprimer_pronos', { p_saison: id })
