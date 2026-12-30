import { ajouterDiscipline } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { cleNom } from '../records/catalogue.js'

/** Identifiant d'un jeu ; un jeu nouveau n'est créé qu'au premier usage. jeu : { id, nom, modele, idee }. Renvoie { id } ou { message }. */
export async function jeuEnBase(groupe, jeu) {
  if (!jeu.idee) return { id: jeu.id }
  const nom = jeu.nom.trim()
  if (nom.length < 2 || nom.length > 30) return { message: 'Écris le nom du jeu (2 à 30 caractères).' }
  const connu = groupe.disciplines.find((d) => d.mode === 'match' && !d.archivee && cleNom(d.nom) === cleNom(nom))
  if (connu) return { id: connu.id }
  const { id, erreur } = await ajouterDiscipline(groupe.id, { nom, modele: jeu.modele ?? null })
  return { id, message: messageErreur(erreur) }
}
