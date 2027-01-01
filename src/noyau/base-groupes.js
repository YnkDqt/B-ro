// Accès base : groupes, membres, joueurs, disciplines, invitations.
import { rpc, supabase } from './supabase.js'

const premiere = (r) => ({ ...r, data: r.data?.[0] ?? null })

/** Groupes où la personne est membre actif, avec son rôle ; les archivés à la fin. */
export async function listerMesGroupes(userId) {
  const { data, error } = await supabase.from('membres').select('role, groupes (id, nom, archive_le, suite_de, idees_cachees, saison)')
    .eq('user_id', userId).eq('statut', 'actif')
  if (error) return { groupes: [], erreur: error }
  const groupes = data.filter((m) => m.groupes).map((m) => ({ ...m.groupes, role: m.role }))
    .sort((a, b) => Number(Boolean(a.archive_le)) - Number(Boolean(b.archive_le)) || a.nom.localeCompare(b.nom, 'fr'))
  return { groupes, erreur: null }
}

/** Tout ce qu'il faut pour afficher un groupe : membres, joueurs, disciplines. */
export async function chargerGroupe(groupeId) {
  const [membres, joueurs, disciplines] = await Promise.all([
    supabase.from('membres').select('user_id, role, statut, rejoint_le, parti_seul').eq('groupe_id', groupeId),
    supabase.from('v_joueurs').select('id, user_id, nom, invite, actif, couleur, nom_avant').eq('groupe_id', groupeId),
    supabase.from('disciplines').select('id, nom, score_victoire, archivee, mode, unite, categorie, sens, suffixe, regles, modele').eq('groupe_id', groupeId).order('nom'),
  ])
  const erreur = membres.error ?? joueurs.error ?? disciplines.error
  if (erreur) return { erreur }
  return { membres: membres.data, joueurs: joueurs.data, disciplines: disciplines.data, erreur: null }
}

export const creerGroupe = (nom) => rpc('creer_groupe', { p_nom: nom })
/** sansProfil : le lien porte le nom d'un pote, mais ce n'est pas moi. */
export const rejoindreGroupe = (code, sansProfil = false) => rpc('rejoindre_groupe', { p_code: code, p_sans_profil: sansProfil })
/** Avant de rejoindre : { groupe, membre, pote, parties, records, derniere } ; pote : le nom porté par le lien, ou null. */
export const apercuInvitation = (code) => rpc('apercu_invitation', { p_code: code }).then(premiere)
/** Ce que contient le profil d'un pote : { nom, parties, records, derniere }. */
export const apercuPote = (joueurId) => rpc('apercu_pote', { p_joueur: joueurId }).then(premiere)
/** joueurId : invitation au nom d'un pote déjà écrit (il reprend son historique en s'inscrivant) ; null : lien général. */
export const creerInvitation = (groupeId, joueurId = null) => rpc('creer_invitation', { p_groupe: groupeId, p_joueur: joueurId })
export const ajouterPotes = (groupeId, noms) => rpc('ajouter_potes', { p_groupe: groupeId, p_noms: noms })
export const renommerPote = (joueurId, nom) => rpc('renommer_pote', { p_joueur: joueurId, p_nom: nom })
export const retirerPote = (joueurId) => rpc('retirer_pote', { p_joueur: joueurId })
export const remettrePote = (joueurId) => rpc('remettre_pote', { p_joueur: joueurId })
export const reprendrePote = (joueurId) => rpc('reprendre_pote', { p_joueur: joueurId })
/** Sépare un compte d'un profil pris par erreur : le profil reprend ce nom, la personne garde sa place avec un profil neuf. */
export const detacherMembre = (joueurId, nom) => rpc('detacher_membre', { p_joueur: joueurId, p_nom: nom })
export const changerCouleur = (joueurId, couleur) => rpc('changer_couleur', { p_joueur: joueurId, p_couleur: couleur })
export const retirerMembre = (groupeId, userId) => rpc('retirer_membre', { p_groupe: groupeId, p_user: userId })
/** Rend son accès à un inscrit que j'ai retiré (pas à qui est parti de lui-même). */
export const reintegrerMembre = (groupeId, userId) => rpc('reintegrer_membre', { p_groupe: groupeId, p_user: userId })
export const quitterGroupe = (groupeId) => rpc('quitter_groupe', { p_groupe: groupeId })

export const archiverGroupe = (groupeId, archive) => rpc('archiver_groupe', { p_groupe: groupeId, p_archive: archive })
/** Nouveau groupe avec les mêmes potes, jeux et records, sans les scores ; objectifs : reprendre aussi ceux à points. Renvoie son identifiant. */
export const refaireGroupe = (groupeId, nom, archiver, objectifs) => rpc('refaire_groupe', { p_groupe: groupeId, p_nom: nom, p_archiver: archiver, p_objectifs: objectifs })

export async function renommerGroupe(groupeId, nom) {
  const { error } = await supabase.from('groupes').update({ nom }).eq('id', groupeId)
  return { erreur: error }
}

/** saison : 'annee', 'trimestre' ou 'jamais'. Réservé à qui a créé le groupe. */
export async function changerSaison(groupeId, saison) {
  const { error } = await supabase.from('groupes').update({ saison }).eq('id', groupeId)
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

export const cacherIdee = (groupeId, nom) => rpc('cacher_idee', { p_groupe: groupeId, p_nom: nom })
export const montrerIdees = (groupeId) => rpc('montrer_idees', { p_groupe: groupeId })
/** Efface un jeu ou un record jamais utilisé ; s'il a servi, il est seulement rangé. */
export const retirerDiscipline = (id) => rpc('retirer_discipline', { p_discipline: id })

export async function modifierDiscipline(id, champs) {
  const { error } = await supabase.from('disciplines').update(champs).eq('id', id)
  return { erreur: error }
}
