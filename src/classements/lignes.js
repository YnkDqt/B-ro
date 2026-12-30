// Lignes de classement prêtes à afficher : rang (ex æquo permis), valeur, largeur de la barre. Pur et testé.
import { texteDelta } from './elo.js'

/** lignes : [{ joueur_id, valeur }]. Barres de 46 % (dernier) à 74 % (premier). */
function classer(lignes, texte) {
  const tri = lignes.map((l) => ({ ...l, valeur: Math.round(Number(l.valeur)) })).sort((a, b) => b.valeur - a.valeur)
  const haut = tri[0]?.valeur
  const bas = tri[tri.length - 1]?.valeur
  return tri.map((l) => ({
    ...l,
    rang: 1 + tri.filter((x) => x.valeur > l.valeur).length,
    texte: texte(l.valeur),
    largeur: haut === bas ? 74 : 46 + 28 * (l.valeur - bas) / (haut - bas),
  }))
}

export const lignesElo = (elo, disciplineId) => classer(
  elo.filter((e) => e.discipline_id === disciplineId).map((e) => ({ joueur_id: e.joueur_id, valeur: e.valeur })), String)

export const lignesSaison = (saison) => classer(
  saison.filter((s) => s.classe).map((s) => ({ joueur_id: s.joueur_id, valeur: s.total, bonus: Math.round(Number(s.bonus)) })), texteDelta)

export const lignesRecords = (parJoueur) => classer(parJoueur.map((p) => ({ joueur_id: p.joueur_id, valeur: p.nb })), String)

/** Où j'en suis, en une phrase. nom : identifiant → nom. */
export function phrasePlace(lignes, moiId, nom) {
  const moi = lignes.find((l) => l.joueur_id === moiId)
  if (!moi) return 'Tu n’es pas encore dans ce classement.'
  if (moi.rang === 1) return lignes.length > 1 ? 'Tu es devant. Tout le monde te vise.' : 'Tu es devant. Il manque des adversaires.'
  const devant = [...lignes].reverse().find((l) => l.valeur > moi.valeur)
  const ecart = devant.valeur - moi.valeur + 1
  return `Il te manque ${ecart} point${ecart > 1 ? 's' : ''} pour passer devant ${nom(devant.joueur_id)}.`
}
