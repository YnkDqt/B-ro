// Ce qu'on écrit sur l'image à partager. De vrais noms, jamais « toi » : elle part chez les autres. Pur et testé.
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { dateCourte } from '../noyau/temps.js'
import { afficherValeur, detailTrail } from '../records/valeurs.js'
import { cotesDe, ordreArrivee } from '../resultats/phrases.js'
import { ecrireScore } from '../resultats/scores.js'
import { nomTitre } from '../titres/titres.js'

const couleursDe = (groupe, ids) => ids.map((id) => joueurDe(groupe, id)?.couleur ?? 'ancien')

/** Un match. titre : le titre gagné ce jour-là, ou null. → { sur, gros, titre, lignes, couleurs, photo } */
export function carteMatch({ resultat, groupe, titre }) {
  const nom = nommer(groupe)
  const { nul, a, b } = cotesDe(resultat)
  const gagnants = enumerer(a.joueurs.map(nom))
  const jeu = groupe.disciplines.find((d) => d.id === resultat.discipline_id)
  const temps = enTemps(jeu)
  const score = a.score !== null && b.score !== null ? `${ecrireScore(a.score, temps)}/${ecrireScore(b.score, temps)}` : null
  return {
    sur: jeu?.nom ?? 'B/ro',
    gros: titre ? nomTitre(titre) : nul ? 'Égalité' : score ?? 'Victoire',
    titre: nul ? enumerer([...a.joueurs, ...b.joueurs].map(nom)) : gagnants,
    lignes: [ordreArrivee(resultat, nom, temps) ?? (nul ? null : `contre ${enumerer(b.joueurs.map(nom))}${titre && score ? `, ${score}` : ''}`), dateCourte(resultat.joue_le)].filter(Boolean),
    couleurs: couleursDe(groupe, nul ? [...a.joueurs, ...b.joueurs] : a.joueurs), photo: resultat.photo_chemin ?? null,
  }
}

/** Une marque. estRecord : elle tient le record du groupe. */
export const carteMarque = ({ perf, record, groupe, estRecord }) => ({
  sur: record.nom, gros: afficherValeur(perf.valeur, record), titre: `${estRecord ? 'Record de ' : ''}${nommer(groupe)(perf.joueur_id)}`,
  lignes: [detailTrail(perf), dateCourte(perf.realise_le)].filter(Boolean), couleurs: couleursDe(groupe, [perf.joueur_id]), photo: perf.preuve_chemin ?? null,
})

/** La plus grande taille, de max à min, où le texte tient dans la largeur. mesurer : (texte, taille) → largeur. */
export function tailleQuiTient(texte, { max, min, largeur, mesurer }) {
  let taille = max
  while (taille > min && mesurer(texte, taille) > largeur) taille -= 4
  return taille
}

/** Coupe un texte en lignes qui tiennent dans la largeur. mesurer : texte → largeur. */
export function enLignes(texte, largeur, mesurer) {
  const lignes = []
  for (const mot of texte.split(' ')) {
    const suite = lignes.length ? `${lignes.at(-1)} ${mot}` : mot
    if (lignes.length && mesurer(suite) <= largeur) lignes[lignes.length - 1] = suite
    else lignes.push(mot)
  }
  return lignes
}
