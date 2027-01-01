// Résultats racontés et face-à-face. Pur et testé.
import { enumerer, joueurDe, joueurDuCompte } from '../groupes/joueurs.js'
import { texteRang } from './places.js'
import { campsDe } from './regles.js'
import { ecrireScore } from './scores.js'

/** Les deux côtés d'une bande de match : vainqueurs, puis tous les autres. Égalité à deux camps : un camp de chaque côté. */
export function cotesDe(resultat) {
  const camps = campsDe(resultat)
  const nul = camps.every((c) => c.rang === camps[0].rang)
  const tries = [...camps].sort((x, y) => x.rang - y.rang)
  const gagnants = nul ? tries.slice(0, 1) : tries.filter((c) => c.rang === tries[0].rang)
  const autres = tries.slice(gagnants.length)
  const duo = camps.length === 2
  return {
    nul,
    a: { joueurs: gagnants.flatMap((c) => c.joueurs), score: duo ? gagnants[0].score : null },
    b: { joueurs: autres.flatMap((c) => c.joueurs), score: duo ? autres[0].score : null },
  }
}

/** « 1. Toi et Léo, 3. Karim, 4. Roro » dès trois camps (ex æquo ensemble), avec les temps d'une course, sinon null. */
export function ordreArrivee(resultat, nom, temps = false) {
  const camps = campsDe(resultat)
  if (camps.length < 3) return null
  const rangs = [...new Set(camps.map((c) => c.rang))].sort((x, y) => x - y)
  return rangs.map((r) => {
    const ici = camps.filter((c) => c.rang === r)
    return `${r}. ${enumerer(ici.flatMap((c) => c.joueurs).map(nom))}${temps && ici[0].score !== null ? ` en\u00a0${ecrireScore(ici[0].score, true)}` : ''}`
  }).join(', ')
}

/** « 11 à 8 », ou '' s'il en manque un. */
export const texteScore = (a, b, temps) => (a !== null && b !== null ? `${ecrireScore(a, temps)} à ${ecrireScore(b, temps)}` : '')

/** « tu as perdu 11 à 8 contre Mehdi » ; nom : fonction identifiant → nom. */
export function phrasePour(resultat, moiId, nom, temps = false) {
  const camps = campsDe(resultat)
  const mien = camps.find((c) => c.joueurs.includes(moiId))
  if (camps.length > 2) {
    return `tu as fini ${texteRang(mien.rang, camps.filter((c) => c.rang === mien.rang).length > 1)} sur ${camps.length}`
  }
  const autre = camps.find((c) => c !== mien)
  const contre = `contre ${enumerer(autre.joueurs.map(nom))}`
  if (mien.rang === autre.rang) return `vous avez fait égalité ${contre}`
  const sujet = mien.joueurs.length > 1 ? `${enumerer([...mien.joueurs.filter((j) => j !== moiId).map(nom), 'toi'])}, vous avez` : 'tu as'
  const [verbe, haut, bas] = mien.rang < autre.rang ? ['gagné', mien, autre] : ['perdu', autre, mien]
  return [sujet, verbe, texteScore(haut.score, bas.score, temps), contre].filter(Boolean).join(' ')
}

/** Adversaires inscrits qui peuvent confirmer (même règle que confirmateurs_resultat en base). */
export function attendus(camps, joueurs, auteurId) {
  const campAuteur = camps.find((c) => c.includes(auteurId))
  return camps.filter((c) => c !== campAuteur).flat().map((id) => joueurs.find((j) => j.id === id))
    .filter((j) => j?.user_id && j.actif && j.id !== auteurId)
}

/** Statut court d'un résultat pas encore compté, ou null. */
export function motStatut(resultat, groupe, nom) {
  if (resultat.statut === 'conteste') return `à revoir${resultat.conteste_par ? ` selon ${nom(joueurDuCompte(groupe, resultat.conteste_par)?.id)}` : ''}`
  if (resultat.statut !== 'en_attente') return null
  const auteur = groupe.joueurs.find((j) => j.user_id === resultat.saisi_par)?.id
  const qui = attendus(campsDe(resultat).map((c) => c.joueurs), groupe.joueurs, auteur).map((j) => nom(j.id))
  return qui.length > 2 ? 'en attente' : `en attente de ${enumerer(qui)}`
}

const sansMatch = { gagnes: 0, perdus: 0, nb: 0 }
export const duelContre = (duels, moiId, autreId) => duels.find((d) => d.joueur_id === moiId && d.adversaire_id === autreId) ?? sansMatch

/** L'adversaire de l'accueil : celui que j'affronte le plus (à égalité, le plus récent) ; null si je n'ai encore joué contre personne. */
export function rivalDe(duels, moiId, autres) {
  const miens = duels.filter((d) => d.joueur_id === moiId && autres.some((j) => j.id === d.adversaire_id))
    .sort((x, y) => y.nb - x.nb || (x.dernier < y.dernier ? 1 : -1))
  return autres.find((j) => j.id === miens[0]?.adversaire_id) ?? null
}

export function titreDuel({ gagnes, perdus, nb }, nom) {
  if (!nb) return 'Tout reste à faire.'
  if (gagnes === perdus) return 'Balle au centre.'
  return gagnes < perdus ? `${nom} mène de ${perdus - gagnes}. Tu laisses passer ça ?` : `Tu mènes de ${gagnes - perdus}. ${nom} le sait.`
}

/** Les mêmes, le camp suivant commence (au jeu en direct) ou passe devant (à la main). */
export const inverser = (camps) => [...camps.slice(1), camps[0]]

/** Rejouer un match noté : à deux camps, la même page déjà remplie ; à plus, le compteur avec les mêmes joueurs. */
export function revancheDe(jeuId, camps) {
  const [a, b, ...autres] = inverser([...camps].sort((x, y) => x.rang - y.rang).map((c) => c.joueurs))
  return autres.length ? { page: 'compter', params: { jeu: jeuId, camps: [a, b, ...autres] } } : { page: 'match', params: { jeu: jeuId, a, b } }
}

/** Écran de réussite après un match noté ou compté. revanche : { partie } à rouvrir, ou { page, params }. resultatId : pour le titre, l'enjeu et la photo. temps : une course, on montre le temps du premier. */
export function bravoMatch({ camps, jeu, jeuId, groupe, moiId, revanche, resultatId, temps = false }) {
  const gagnants = camps.filter((c) => c.rang === 1).flatMap((c) => c.joueurs)
  const nul = camps.every((c) => c.rang === 1)
  const qui = attendus(camps.map((c) => c.joueurs), groupe.joueurs, moiId)
  const [haut, bas] = [...camps].sort((a, b) => a.rang - b.rang)
  const complet = camps.length === 2 && !nul && haut.score !== null && bas.score !== null
  return {
    joueurId: gagnants[0], sur: jeu, gros: nul ? 'Égalité' : temps && haut.score !== null ? ecrireScore(haut.score, true) : complet ? `${haut.score}/${bas.score}` : joueurDe(groupe, gagnants[0]).nom,
    titre: nul ? 'Personne ne lâche rien.' : `Victoire de ${enumerer(gagnants.map((id) => joueurDe(groupe, id).nom))}`,
    texte: qui.length ? `${enumerer(qui.map((j) => j.nom))} ${qui.length > 1 ? 'peuvent' : 'peut'} confirmer, et ça compte.` : 'Personne en face n’a de compte : ça compte tout de suite.',
    mot: 'Voir le classement', vers: 'classement', versParams: { jeu: jeuId }, revanche, resultatId,
  }
}
