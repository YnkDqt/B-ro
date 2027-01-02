// Les badges d'une personne : ce qu'elle a fait, en paliers. Tout se recalcule depuis les matchs et les marques, rien n'est enregistré. Pur et testé.

/** quoi : ce qu'on compte, au singulier puis au pluriel. */
export const BADGES = [
  { id: 'partant', nom: 'Toujours partant', paliers: [1, 10, 50, 200], quoi: ['match joué', 'matchs joués'] },
  { id: 'gagnant', nom: 'Ça gagne', paliers: [1, 10, 50, 100], quoi: ['victoire', 'victoires'] },
  { id: 'feu', nom: 'En feu', paliers: [3, 5, 10], quoi: ['victoire d’affilée', 'victoires d’affilée'], recap: 'La plus belle série' },
  { id: 'revanche', nom: 'Revanchard', paliers: [1, 5, 20], quoi: ['revanche prise sur qui venait de gagner', 'revanches prises sur qui venait de gagner'] },
  { id: 'bourreau', nom: 'Bourreau', paliers: [5, 15, 40], quoi: ['victoire contre la même personne', 'victoires contre la même personne'] },
  { id: 'curieux', nom: 'Touche-à-tout', paliers: [3, 10, 20], quoi: ['jeu différent', 'jeux différents'], recap: 'La première fois à chaque jeu' },
  { id: 'journee', nom: 'Grosse journée', paliers: [5, 10, 20], quoi: ['match dans la même journée', 'matchs dans la même journée'], recap: 'Ce jour-là' },
  { id: 'nuit', nom: 'Couche-tard', paliers: [1, 5, 15], quoi: ['match entre minuit et 5 h', 'matchs entre minuit et 5 h'] },
  { id: 'records', nom: 'Polyvalent', paliers: [1, 5, 15], quoi: ['record perso', 'records perso'], recap: 'La première marque de chacun' },
  { id: 'progres', nom: 'Toujours mieux', paliers: [1, 5, 20], quoi: ['record perso amélioré', 'records perso améliorés'] },
  { id: 'photo', nom: 'Photo à l’appui', paliers: [1, 10, 30], quoi: ['marque avec photo', 'marques avec photo'] },
  { id: 'max', nom: 'One hundred and eighty', paliers: [1, 5, 20], quoi: ['180 aux fléchettes', '180 aux fléchettes'] },
  { id: 'titres', nom: 'Champion du monde', paliers: [1, 3, 5], quoi: ['titre tenu en ce moment dans ce groupe', 'titres tenus en ce moment dans ce groupe'] },
  { id: 'saisons', nom: 'Roi de la saison', paliers: [1, 3, 5], quoi: ['saison gagnée dans ce groupe', 'saisons gagnées dans ce groupe'] },
  { id: 'olympien', nom: 'Olympien', paliers: [1, 2, 4], quoi: ['olympiade gagnée dans ce groupe', 'olympiades gagnées dans ce groupe'] },
  { id: 'perdant', nom: 'Bon perdant', paliers: [3, 5, 10], quoi: ['défaite d’affilée', 'défaites d’affilée'], recap: 'La plus longue série' },
  { id: 'lanterne', nom: 'Lanterne rouge', paliers: [1, 5, 15], quoi: ['dernière place à quatre ou plus', 'dernières places à quatre ou plus'] },
]
/** Le mur : [{ id, nom, niveau, sur, texte, suite, etapes, recap, liste }], les plus avancés d'abord. preuves : preuves(). niveau 0 : pas encore gagné. suite : ce qu'il faut pour le palier d'après, ou null au dernier.
 * etapes : les paliers atteints, [{ texte, le }] ; recap : le titre de la liste ; liste : ce qui a compté, du plus récent au plus ancien. */
export function murBadges(preuves) {
  return BADGES.map(({ id, nom, paliers, quoi, recap = 'Ce qui a compté' }) => {
    const { nb, liste, jalons, avec } = preuves[id]
    const dire = (n) => `${n} ${quoi[n > 1 ? 1 : 0]}`
    const atteints = paliers.filter((p) => nb >= p)
    return {
      id, nom, niveau: atteints.length, sur: paliers.length, texte: nb ? dire(nb) : 'Rien pour l’instant', suite: atteints.length < paliers.length ? dire(paliers[atteints.length]) : null,
      etapes: atteints.map((p) => ({ texte: dire(p), le: jalons.find((j) => j.n >= p)?.le ?? null })), recap: avec ? `Contre ${avec}` : recap, liste: liste.toReversed(),
    }
  }).sort((a, b) => b.niveau / b.sur - a.niveau / a.sur || b.niveau - a.niveau)
}
