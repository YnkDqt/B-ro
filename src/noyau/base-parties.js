// Accès base : parties comptées en direct.
import { rpc, supabase } from './supabase.js'

const CHAMPS = 'id, statut, etat, version, maj_le'

/** Parties en cours du groupe, la plus récente d'abord. */
export async function chargerParties(groupeId) {
  const { data, error } = await supabase.from('parties').select(CHAMPS).eq('groupe_id', groupeId).eq('statut', 'en_cours').order('maj_le', { ascending: false })
  return { parties: data ?? [], erreur: error }
}

export async function lirePartie(id) {
  const { data, error } = await supabase.from('parties').select(CHAMPS).eq('id', id).single()
  return { data, erreur: error }
}

/** La partie comptée en direct d'où vient un match (son état, avec tous les coups), ou null s'il a été noté à la main. */
export async function partieDuMatch(resultatId) {
  const { data } = await supabase.from('parties').select('etat').eq('resultat_id', resultatId).maybeSingle()
  return data?.etat ?? null
}

export const ouvrirPartie = (groupeId, etat) => rpc('ouvrir_partie', { p_groupe: groupeId, p_etat: etat })
export const enregistrerPartie = (id, version, etat) => rpc('enregistrer_partie', { p_partie: id, p_version: version, p_etat: etat })
export const conclurePartie = (id, disciplineId, camps) => rpc('conclure_partie', { p_partie: id, p_discipline: disciplineId, p_camps: camps })
export const abandonnerPartie = (id) => rpc('abandonner_partie', { p_partie: id })
