// Accès base : groupes, membres, joueurs, disciplines, invitations.
import { rpc, supabase } from './supabase.js'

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
    supabase.from('v_joueurs').select('id, user_id, nom, invite, actif, couleur').eq('groupe_id', groupeId),
    supabase.from('disciplines').select('id, nom, score_victoire, archivee, mode, unite, categorie, sens, suffixe, regles, modele').eq('groupe_id', groupeId).order('nom'),
  ])
  const erreur = membres.error ?? joueurs.error ?? disciplines.error
  if (erreur) return { erreur }
  return { membres: membres.data, joueurs: joueurs.data, disciplines: disciplines.data, erreur: null }
}

export const creerGroupe = (nom) => rpc('creer_groupe', { p_nom: nom })
export const rejoindreGroupe = (code) => rpc('rejoindre_groupe', { p_code: code })
/** joueurId : invitation au nom d'un pote déjà écrit (il reprend son historique en s'inscrivant) ; null : lien général. */
export const creerInvitation = (groupeId, joueurId = null) => rpc('creer_invitation', { p_groupe: groupeId, p_joueur: joueurId })
export const ajouterPotes = (groupeId, noms) => rpc('ajouter_potes', { p_groupe: groupeId, p_noms: noms })
export const renommerPote = (joueurId, nom) => rpc('renommer_pote', { p_joueur: joueurId, p_nom: nom })
export const retirerPote = (joueurId) => rpc('retirer_pote', { p_joueur: joueurId })
export const remettrePote = (joueurId) => rpc('remettre_pote', { p_joueur: joueurId })
export const reprendrePote = (joueurId) => rpc('reprendre_pote', { p_joueur: joueurId })
export const changerCouleur = (joueurId, couleur) => rpc('changer_couleur', { p_joueur: joueurId, p_couleur: couleur })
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

/** Nouveau jeu ({ nom }) ou nouveau record ({ nom, unite: 'temps' | 'points', sens: 'min' | 'max', categorie, suffixe }). Renvoie son identifiant. */
export async function ajouterDiscipline(groupeId, { nom, unite = null, sens = null, categorie = null, suffixe = null, modele = null }) {
  const { data, error } = await supabase.from('disciplines')
    .insert({ groupe_id: groupeId, nom, mode: unite ? 'performance' : 'match', unite, sens, categorie, suffixe, modele }).select('id').single()
  return { id: data?.id, erreur: error }
}

/** Change la catégorie de tous les records d'une catégorie ; les idées citées sont créées dans la nouvelle. */
export async function renommerCategorie(groupeId, ids, idees, categorie) {
  const { error } = ids.length ? await supabase.from('disciplines').update({ categorie }).in('id', ids) : {}
  if (error || !idees.length) return { erreur: error ?? null }
  const r = await supabase.from('disciplines').insert(idees.map(({ nom, unite, sens, suffixe }) => ({ groupe_id: groupeId, nom, mode: 'performance', unite, sens, suffixe, categorie })))
  return { erreur: r.error }
}

/** Cache une idée de record : elle est créée déjà rangée. */
export async function cacherIdee(groupeId, { nom, unite, sens, suffixe, categorie }) {
  const { error } = await supabase.from('disciplines').insert({ groupe_id: groupeId, nom, mode: 'performance', unite, sens, suffixe, categorie, archivee: true })
  return { erreur: error }
}

export async function modifierDiscipline(id, champs) {
  const { error } = await supabase.from('disciplines').update(champs).eq('id', id)
  return { erreur: error }
}
