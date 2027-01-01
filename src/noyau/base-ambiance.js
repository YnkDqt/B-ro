// Accès base : records visés (« Je vais le battre »), photo d'une partie, gages du groupe, titres, et souvenir d'il y a un an.
import { CHAMPS_RESULTAT } from './base-resultats.js'
import { rpc, supabase } from './supabase.js'

const JOUR = 86400000
const AUTOUR = 3 // jours avant et après la date anniversaire

/** Les matchs et les marques d'il y a un an, à quelques jours près. */
async function chargerAnniversaire(groupeId, maintenant = new Date()) {
  const centre = new Date(maintenant)
  centre.setFullYear(centre.getFullYear() - 1)
  const [debut, fin] = [-AUTOUR, AUTOUR].map((n) => new Date(centre.getTime() + n * JOUR).toISOString())
  const [matchs, marques] = await Promise.all([
    supabase.from('resultats').select(CHAMPS_RESULTAT)
      .eq('groupe_id', groupeId).eq('statut', 'confirme').gte('joue_le', debut).lt('joue_le', fin).order('joue_le', { ascending: false }).limit(50),
    supabase.from('v_records_historique').select('id, discipline_id, joueur_id, valeur, distance_km, denivele_m, duree_s, realise_le')
      .eq('groupe_id', groupeId).gte('realise_le', debut).lt('realise_le', fin).order('realise_le', { ascending: false }).limit(50),
  ])
  return { anniversaire: { matchs: matchs.data ?? [], marques: marques.data ?? [] }, erreur: matchs.error ?? marques.error }
}

export async function chargerAmbiance(groupeId) {
  const [annonces, gages, titres, souvenirs] = await Promise.all([
    supabase.from('v_annonces').select('id, discipline_id, joueur_id, tenant_id, valeur, cree_le, limite, tenue_le, etat').eq('groupe_id', groupeId).order('cree_le', { ascending: false }).limit(50),
    supabase.from('idees_gages').select('id, texte').eq('groupe_id', groupeId).order('cree_le'),
    rpc('titres', { p_groupe: groupeId }),
    chargerAnniversaire(groupeId),
  ])
  return {
    annonces: annonces.data ?? [], ideesGages: gages.data ?? [], titres: titres.data ?? [], anniversaire: souvenirs.anniversaire,
    erreur: annonces.error ?? gages.error ?? titres.erreur ?? souvenirs.erreur,
  }
}

export const annoncerRecord = (disciplineId, jours) => rpc('annoncer_record', { p_discipline: disciplineId, p_jours: jours })
export const retirerAnnonce = (id) => rpc('retirer_annonce', { p_annonce: id })
export const ajouterPhoto = (resultatId, chemin) => rpc('ajouter_photo', { p_resultat: resultatId, p_chemin: chemin })
export const retirerPhoto = (resultatId) => rpc('retirer_photo', { p_resultat: resultatId })
export const ajouterGage = (groupeId, texte) => rpc('ajouter_gage', { p_groupe: groupeId, p_texte: texte })
export const retirerGage = (id) => rpc('retirer_gage', { p_gage: id })
