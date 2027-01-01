// Les titres : un par jeu, gagné comme une ceinture. La base dit qui le tient (fonction titres, 20_ambiance.sql). Pur et testé.

export const nomTitre = (titre) => (titre.joueurs.length > 1 ? 'Co-champions du monde' : 'Champion du monde')
export const titreDuJeu = (titres, disciplineId) => titres.find((t) => t.discipline_id === disciplineId) ?? null
/** Le titre gagné dans ce match et pas encore perdu. */
export const titreDuMatch = (titres, resultatId) => titres.find((t) => t.resultat_id === resultatId) ?? null
export const titresDe = (titres, joueurId) => titres.filter((t) => t.joueurs.includes(joueurId))

/** « depuis le 31 déc., défendu 2 fois » */
export const depuisQuand = (titre, date) => `depuis le ${date}${titre.defenses ? `, défendu ${titre.defenses} fois` : ''}`
