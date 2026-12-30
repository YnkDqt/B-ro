// Jeux proposés à la saisie : ceux du groupe (le dernier joué d'abord), puis des idées. Pur et testé.
import { cleNom } from '../records/catalogue.js'

const IDEES_JEUX = ['Mario Kart', 'Pétanque', 'Cartes', 'Monopoly']

export function jeuxProposes(disciplines, resultats) {
  const dernier = (id) => resultats.find((r) => r.discipline_id === id)?.joue_le ?? ''
  const pris = new Set(disciplines.map((d) => cleNom(d.nom)))
  return [
    ...disciplines.filter((d) => d.mode === 'match' && !d.archivee)
      .sort((a, b) => (dernier(a.id) === dernier(b.id) ? a.nom.localeCompare(b.nom, 'fr') : dernier(a.id) < dernier(b.id) ? 1 : -1)),
    ...IDEES_JEUX.filter((nom) => !pris.has(cleNom(nom))).map((nom) => ({ id: `idee:${nom}`, nom, idee: true })),
  ]
}

/** Vrai si ce jeu se joue plutôt chacun pour soi : comme la dernière partie, sinon les jeux de société. */
export function chacunPourSoi(jeu, resultats) {
  const derniere = resultats.find((r) => r.discipline_id === jeu.id)
  return derniere ? derniere.camps.length > 2 : cleNom(jeu.nom) === 'monopoly'
}
