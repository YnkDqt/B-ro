// Les badges d'une personne : ce qu'elle a fait, en paliers. Tout se recalcule depuis les matchs et les marques, rien n'est enregistré. Pur et testé.

/** Les mêmes niveaux pour tous les badges. Bronze vient vite, Légende demande des mois ou des années. */
export const NIVEAUX = ['Bronze', 'Argent', 'Or', 'Légende']

/** paliers : un par niveau. quoi : ce qu'on compte, au singulier puis au pluriel. */
export const BADGES = [
  { id: 'partant', nom: 'Toujours partant', paliers: [10, 50, 200, 500], quoi: ['match joué', 'matchs joués'] },
  { id: 'gagnant', nom: 'Ça gagne', paliers: [5, 25, 100, 250], quoi: ['victoire', 'victoires'] },
  { id: 'feu', nom: 'En feu', paliers: [3, 6, 10, 15], quoi: ['victoire d’affilée', 'victoires d’affilée'], recap: 'La plus belle série' },
  { id: 'revanche', nom: 'Revanchard', paliers: [3, 10, 30, 75], quoi: ['revanche prise sur qui venait de gagner', 'revanches prises sur qui venait de gagner'] },
  { id: 'bourreau', nom: 'Bourreau', paliers: [5, 15, 40, 100], quoi: ['victoire contre la même personne', 'victoires contre la même personne'] },
  { id: 'curieux', nom: 'Touche-à-tout', paliers: [5, 10, 20, 40], quoi: ['jeu différent', 'jeux différents'], recap: 'La première fois à chaque jeu' },
  { id: 'journee', nom: 'Grosse journée', paliers: [5, 10, 15, 25], quoi: ['match dans la même journée', 'matchs dans la même journée'], recap: 'Ce jour-là' },
  { id: 'nuit', nom: 'Couche-tard', paliers: [3, 10, 25, 50], quoi: ['match entre minuit et 5 h', 'matchs entre minuit et 5 h'] },
  { id: 'records', nom: 'Polyvalent', paliers: [3, 10, 20, 40], quoi: ['record perso', 'records perso'], recap: 'La première marque de chacun' },
  { id: 'progres', nom: 'Toujours mieux', paliers: [3, 10, 30, 75], quoi: ['record perso amélioré', 'records perso améliorés'] },
  { id: 'photo', nom: 'Photo à l’appui', paliers: [5, 20, 50, 100], quoi: ['marque avec photo', 'marques avec photo'] },
  { id: 'max', nom: 'One hundred and eighty', paliers: [1, 5, 20, 50], quoi: ['180 aux fléchettes', '180 aux fléchettes'] },
  { id: 'titres', nom: 'Champion du monde', paliers: [1, 3, 6, 10], quoi: ['titre tenu en ce moment dans ce groupe', 'titres tenus en ce moment dans ce groupe'] },
  { id: 'saisons', nom: 'Roi de la saison', paliers: [1, 3, 5, 10], quoi: ['saison gagnée dans ce groupe', 'saisons gagnées dans ce groupe'] },
  { id: 'olympien', nom: 'Olympien', paliers: [1, 2, 3, 5], quoi: ['olympiade gagnée dans ce groupe', 'olympiades gagnées dans ce groupe'] },
  { id: 'perdant', nom: 'Bon perdant', paliers: [3, 6, 10, 15], quoi: ['défaite d’affilée', 'défaites d’affilée'], recap: 'La plus longue série' },
  { id: 'lanterne', nom: 'Lanterne rouge', paliers: [3, 10, 25, 50], quoi: ['dernière place à quatre ou plus', 'dernières places à quatre ou plus'] },
  { id: 'fil', nom: 'Sur le fil', paliers: [3, 10, 25, 50], quoi: ['victoire d’un seul point', 'victoires d’un seul point'] },
  { id: 'fanny', nom: 'Fanny', paliers: [1, 3, 10, 25], quoi: ['victoire contre un adversaire resté à zéro', 'victoires contre un adversaire resté à zéro'] },
  { id: 'tombeur', nom: 'Tombeur', paliers: [1, 5, 15, 40], quoi: ['titre de champion du monde arraché', 'titres de champion du monde arrachés'] },
  { id: 'bete', nom: 'Bête noire vaincue', paliers: [1, 3, 6, 10], quoi: ['victoire après cinq défaites de suite contre la même personne', 'victoires après cinq défaites de suite contre la même personne'] },
  { id: 'parole', nom: 'Parole tenue', paliers: [1, 3, 8, 15], quoi: ['record annoncé puis battu', 'records annoncés puis battus'] },
  { id: 'flambeur', nom: 'Flambeur', paliers: [3, 10, 25, 50], quoi: ['pari gagné', 'paris gagnés'] },
  { id: 'gueule', nom: 'Grande gueule', paliers: [5, 25, 75, 200], quoi: ['match ou marque où ça a chambré', 'matchs ou marques où ça a chambré'] },
  { id: 'fidele', nom: 'Fidèle', paliers: [4, 10, 26, 52], quoi: ['semaine de suite avec un match', 'semaines de suite avec un match'], recap: 'Le premier match de chaque semaine' },
  { id: 'marathonien', nom: 'Marathonien', paliers: [1, 3, 6, 10], quoi: ['course sur route de 42 km ou plus', 'courses sur route de 42 km ou plus'] },
  { id: 'bornes', nom: 'Avaleur de bornes', paliers: [50, 150, 500, 1000], quoi: ['km couru sur route', 'km courus sur route'] },
  { id: 'traileur', nom: 'Traileur', paliers: [50, 200, 600, 1500], quoi: ['km-effort en trail', 'km-effort en trail'] },
  { id: 'maitre', nom: 'Maître du jeu', paliers: [1, 3, 8, 20], quoi: ['concours animé', 'concours animés'] },
  { id: 'mission', nom: 'Mission accomplie', paliers: [1, 5, 15, 30], quoi: ['objectif de l’année réussi', 'objectifs de l’année réussis'] },
  { id: 'carton', nom: 'Carton plein', paliers: [1, 2, 3, 5], quoi: ['année avec tous ses objectifs réussis, trois au moins', 'années avec tous leurs objectifs réussis, trois au moins'] },
  { id: 'patron', nom: 'Patron', paliers: [1, 3, 8, 15], quoi: ['record tenu en ce moment dans ce groupe', 'records tenus en ce moment dans ce groupe'] },
  { id: 'tournoi', nom: 'Vainqueur de tournoi', paliers: [1, 3, 8, 20], quoi: ['tournoi gagné', 'tournois gagnés'] },
]

/** Le mur : [{ id, nom, niveau, sur, rang, texte, suite, etapes, recap, liste }], les plus avancés d'abord. preuves : preuves(). niveau 0 : pas encore gagné ; rang : « Or ». suite : ce qu'il faut pour le niveau d'après, ou null au dernier.
 * etapes : les quatre niveaux, [{ nom, texte, fait, le }] ; recap : le titre de la liste ; liste : ce qui a compté, du plus récent au plus ancien. */
export function murBadges(preuves) {
  return BADGES.map(({ id, nom, paliers, quoi, recap = 'Ce qui a compté' }) => {
    const { nb, liste, jalons, avec } = preuves[id]
    const dire = (n) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${quoi[n > 1 ? 1 : 0]}`
    const niveau = paliers.filter((p) => nb >= p).length
    return {
      id, nom, niveau, sur: paliers.length, rang: NIVEAUX[niveau - 1] ?? null, texte: nb ? dire(nb) : 'Rien pour l’instant', suite: niveau < paliers.length ? dire(paliers[niveau]) : null,
      etapes: paliers.map((p, i) => ({ nom: NIVEAUX[i], texte: dire(p), fait: i < niveau, le: (i < niveau && jalons.find((j) => j.n >= p)?.le) || null })), recap: avec ? `Contre ${avec}` : recap, liste: liste.toReversed(),
    }
  }).sort((a, b) => b.niveau - a.niveau)
}
