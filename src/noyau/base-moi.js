// Accès base : tout ce que j'ai fait, dans tous les groupes dont je suis membre (la base ne montre que ceux-là), et l'espace d'un pote dans un groupe.
import { supabase } from './supabase.js'

const TOUT = 1000
const PARTIES = 200
const MATCH = 'id, discipline_id, joue_le, saisi_le, camps (numero, rang, score, camp_joueurs (joueur_id))'
const MARQUE = 'id, discipline_id, joueur_id, valeur, distance_km, denivele_m, duree_s, realise_le, statut, preuve_chemin, preuve_par'

/** Parties comptées en direct et enregistrées, les plus récentes d'abord : de quoi calculer les moyennes aux fléchettes. */
const partiesFinies = () => supabase.from('parties').select('resultat_id, etat').eq('statut', 'finie').eq('etat->>moteur', 'x01').order('maj_le', { ascending: false }).limit(PARTIES)

/** Ce qu'une personne a fait à côté des matchs, pour ses badges : paris tranchés où elle a misé, records annoncés et battus, mots pour chambrer, concours animés ; et les tournois, dont on lit le vainqueur. joueurs : ses identifiants ; groupeId : ce groupe seulement, sinon tous les miens. */
async function chargerGestes({ userId, joueurs, groupeId }) {
  const ici = (requete) => (groupeId ? requete.eq('groupe_id', groupeId) : requete)
  const vide = { data: [], error: null }
  const [paris, annonces, mots, concours, tournois] = await Promise.all([
    joueurs.length ? ici(supabase.from('paris').select('id, groupe_id, question, options, gagnante, verdict_le, mises (joueur_id, choix)').eq('statut', 'resolu')).limit(TOUT) : vide,
    joueurs.length ? supabase.from('v_annonces').select('id, groupe_id, discipline_id, cree_le, tenue_le').in('joueur_id', joueurs).eq('etat', 'tenue').limit(TOUT) : vide,
    userId ? ici(supabase.from('mots').select('groupe_id, resultat_id, performance_id, texte, cree_le, resultats (discipline_id), performances (discipline_id)').eq('auteur', userId).is('objectif_id', null)).limit(TOUT) : vide,
    userId ? ici(supabase.from('concours').select('id, groupe_id, nom, fini_le').eq('anime_par', userId).eq('statut', 'fini')).limit(TOUT) : vide,
    joueurs.length ? ici(supabase.from('tournois').select(`id, groupe_id, discipline_id, formule, camps, resultats (tournoi_match, statut, ${MATCH})`)).limit(TOUT) : vide,
  ])
  return { gestes: { paris: paris.data ?? [], annonces: annonces.data ?? [], mots: mots.data ?? [], concours: concours.data ?? [], tournois: tournois.data ?? [] }, erreur: paris.error ?? annonces.error ?? mots.error ?? concours.error ?? tournois.error }
}

/** Mes joueurs et ceux de mes groupes, leurs jeux et records, mes performances, les matchs confirmés. */
export async function chargerMoi(userId) {
  const [joueurs, disciplines, resultats, parties] = await Promise.all([
    supabase.from('v_joueurs').select('id, groupe_id, user_id, nom, invite'),
    supabase.from('disciplines').select('id, groupe_id, nom, mode, unite, sens, categorie, suffixe, modele'),
    supabase.from('resultats').select(MATCH)
      .eq('statut', 'confirme').order('joue_le', { ascending: false }).limit(TOUT),
    partiesFinies(),
  ])
  const erreur = joueurs.error ?? disciplines.error ?? resultats.error ?? parties.error
  if (erreur) return { erreur }
  const miens = joueurs.data.filter((j) => j.user_id === userId).map((j) => j.id)
  const [perfs, { gestes, erreur: erreurGestes }] = await Promise.all([
    miens.length
      ? supabase.from('performances').select(MARQUE).in('joueur_id', miens).neq('statut', 'annule').order('realise_le', { ascending: false }).limit(TOUT)
      : { data: [] },
    chargerGestes({ userId, joueurs: miens }),
  ])
  return { joueurs: joueurs.data, disciplines: disciplines.data, resultats: resultats.data, parties: parties.data, performances: perfs.data ?? [], gestes, erreur: perfs.error ?? erreurGestes ?? null }
}

/** Les matchs confirmés d'un groupe, et les marques et gestes d'un de ses joueurs, dans ce groupe seulement. */
export async function chargerPote(groupeId, { id: joueurId, user_id: userId }) {
  const [resultats, perfs, parties, { gestes, erreur }] = await Promise.all([
    supabase.from('resultats').select(MATCH).eq('groupe_id', groupeId).eq('statut', 'confirme').order('joue_le', { ascending: false }).limit(TOUT),
    supabase.from('performances').select(MARQUE).eq('joueur_id', joueurId).neq('statut', 'annule').order('realise_le', { ascending: false }).limit(TOUT),
    partiesFinies().eq('groupe_id', groupeId),
    chargerGestes({ userId, joueurs: [joueurId], groupeId }),
  ])
  return { resultats: resultats.data ?? [], performances: perfs.data ?? [], parties: parties.data ?? [], gestes, erreur: resultats.error ?? perfs.error ?? parties.error ?? erreur }
}
