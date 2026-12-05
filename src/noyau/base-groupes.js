// Accès base : groupes, membres, joueurs, disciplines, invitations.
import { supabase } from './supabase.js'

const rpc = async (nom, args) => {
  const { data, error } = await supabase.rpc(nom, args)
  return { data, erreur: error }
}

/** Groupes où la personne est membre actif, avec son rôle. */
export async function listerMesGroupes(userId) {
  const { data, error } = await supabase.from('membres').select('role, groupes (id, nom)')
    .eq('user_id', userId).eq('statut', 'actif')
  if (error) return { groupes: [], erreur: error }
  const groupes = data.filter((m) => m.groupes).map((m) => ({ ...m.groupes, role: m.role }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return { groupes, erreur: null }
}

/** Tout ce qu'il faut pour afficher un groupe : membres, joueurs, disciplines. */
export async function chargerGroupe(groupeId) {
  const [membres, joueurs, disciplines] = await Promise.all([
    supabase.from('membres').select('user_id, role, statut, rejoint_le').eq('groupe_id', groupeId),
    supabase.from('v_joueurs').select('id, user_id, nom, invite, actif').eq('groupe_id', groupeId),
    supabase.from('disciplines').select('id, nom, score_victoire, archivee, mode, unite').eq('groupe_id', groupeId).order('nom'),
  ])
  const erreur = membres.error ?? joueurs.error ?? disciplines.error
  if (erreur) return { erreur }
  return { membres: membres.data, joueurs: joueurs.data, disciplines: disciplines.data, erreur: null }
}

export const creerGroupe = (nom) => rpc('creer_groupe', { p_nom: nom })
export const rejoindreGroupe = (code) => rpc('rejoindre_groupe', { p_code: code })
export const creerInvitation = (groupeId) => rpc('creer_invitation', { p_groupe: groupeId })
export const retirerMembre = (groupeId, userId) => rpc('retirer_membre', { p_groupe: groupeId, p_user: userId })
export const quitterGroupe = (groupeId) => rpc('quitter_groupe', { p_groupe: groupeId })

export async function renommerGroupe(groupeId, nom) {
  const { error } = await supabase.from('groupes').update({ nom }).eq('id', groupeId)
  return { erreur: error }
}

export async function choisirGroupeCourant(userId, groupeId) {
  const { error } = await supabase.from('profils').update({ groupe_courant: groupeId }).eq('id', userId)
  return { erreur: error }
}

/** unite : null (match), 'temps' ou 'points' (performance). */
export async function ajouterDiscipline(groupeId, nom, scoreVictoire, unite) {
  const { error } = await supabase.from('disciplines')
    .insert({ groupe_id: groupeId, nom, score_victoire: scoreVictoire, mode: unite ? 'performance' : 'match', unite })
  return { erreur: error }
}

export async function modifierDiscipline(id, champs) {
  const { error } = await supabase.from('disciplines').update(champs).eq('id', id)
  return { erreur: error }
}
