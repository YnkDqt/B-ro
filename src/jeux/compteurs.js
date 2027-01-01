// Réglages des compteurs proposés pour chaque jeu. camps : 'deux' (deux équipes), 'solo' (chacun pour soi), 'choix'.
const o = (cle, titre, choix, defaut = choix[0][0]) => ({ cle, titre, defaut, choix: choix.map(([id, nom]) => ({ id, nom })) })
const gagnantes = (...n) => o('manches', 'Manches gagnantes', n.map((x) => [x, String(x)]))
const cible = (titre, ...n) => o('cible', titre, n.map((x) => [x, x ? String(x) : 'Sans limite']))

const x01 = (depart) => ({
  id: String(depart), nom: String(depart), moteur: 'x01', camps: 'choix', fixe: { depart },
  options: [o('sortie', 'Pour finir', [['double', 'Sur un double'], ['simple', 'N’importe comment']]), gagnantes(1, 2, 3, 5)],
})
/** Points notés à chaque manche. sens 'min' : le plus petit total gagne. */
const manches = (nom, fixe, options = [], camps = 'solo') => ({ id: fixe.calcul ?? 'manches', nom, moteur: 'manches', camps, fixe: { sens: 'max', ...fixe }, options })
/** Décompte de fin de partie, ligne par ligne : chaque manche porte un nom. */
const decompte = (...lignes) => manches('Le décompte final', { lignes, tours: lignes.length })
const echanges = (nom, fixe, options) => ({ id: 'points', nom, moteur: 'echanges', camps: 'deux', fixe, options })
/** Une course. allure : ce que l'app calcule avec la distance (src/parties/course.js) ; null, sans parcours. */
const course = (allure, camps = 'solo') => ({ id: 'chrono', nom: 'Au chrono', moteur: 'chrono', camps, fixe: { allure }, options: [] })
const raquette = { id: 'tennis', nom: 'Sets et jeux', moteur: 'tennis', camps: 'deux', fixe: {}, options: [o('manches', 'Sets gagnants', [[2, '2'], [1, '1'], [3, '3']]), o('egalite', 'À 40 partout', [['avantage', 'Avantage'], ['or', 'Point décisif']])] }

/** Pour tout jeu que l'app ne connaît pas. */
export const COMPTEURS_LIBRES = [
  manches('Des points à chaque manche', {}, [
    o('sens', 'Qui gagne ?', [['max', 'Le plus de points'], ['min', 'Le moins de points']]), cible('On s’arrête à', 0, 50, 100, 500, 1000)], 'choix'),
  echanges('Un point à la fois', {}, [cible('On gagne à', 0, 5, 10, 11, 21), gagnantes(1, 2, 3)]),
]

export const COMPTEURS = {
  flechettes: [x01(501), x01(301), { id: 'cricket', nom: 'Cricket', moteur: 'cricket', camps: 'choix', fixe: {}, options: [] }],
  babyfoot: [echanges('But par but', {}, [cible('On gagne à', 10, 5, 7), gagnantes(1, 2, 3)])],
  billard: [echanges('Partie par partie', {}, [cible('Parties gagnantes', 2, 1, 3, 5)])],
  petanque: [{ ...echanges('Mène par mène', { pas: 6 }, [cible('On gagne à', 13, 11, 7)]), id: 'menes' }],
  molkky: [{ id: 'molkky', nom: '50 pile', moteur: 'molkky', camps: 'choix', fixe: {}, options: [] }],
  bowling: [{ id: 'bowling', nom: '10 carreaux', moteur: 'bowling', camps: 'solo', fixe: {}, options: [] }],
  minigolf: [manches('Coups par piste', { sens: 'min' }, [o('tours', 'Nombre de pistes', [[18, '18'], [9, '9'], [12, '12']])])],
  pingpong: [echanges('Point par point', { cible: 11, ecart: 2, service: '2', changement: 5 }, [gagnantes(3, 1, 2, 4)])],
  badminton: [
    { ...echanges('En 15 points', { cible: 15, ecart: 2, plafond: 21, service: 'gagnant', changement: 8 }, [gagnantes(2, 1)]), id: '15' },
    { ...echanges('En 21 points', { cible: 21, ecart: 2, plafond: 30, service: 'gagnant', changement: 11 }, [gagnantes(2, 1)]), id: '21' },
  ],
  tennis: [raquette],
  padel: [raquette],
  belote: [manches('Belote classique', { calcul: 'belote' }, [cible('On gagne à', 1000, 501, 1500, 2000)], 'deux'), manches('Coinche, points libres', {}, [cible('On gagne à', 1000, 500, 2000)], 'deux')],
  tarot: [{ ...manches('Barème officiel', { calcul: 'tarot' }), min: 3, max: 5 }],
  uno: [manches('Partie en points', { calcul: 'uno' }, [cible('On gagne à', 500, 200, 300)])],
  skyjo: [manches('Doublage automatique', { calcul: 'skyjo', sens: 'min' }, [cible('On s’arrête à', 100, 50)])],
  sixquiprend: [manches('Têtes de bœuf', { sens: 'min', cible: 66, strict: true })],
  septwonders: [decompte('Conflits militaires', 'Trésor', 'Merveille', 'Cartes bleues', 'Cartes jaunes', 'Cartes vertes', 'Cartes violettes')],
  citadelles: [decompte('Prix des quartiers', 'Bonus')],
  pilipili: [manches('Pilis par manche', { sens: 'min' }, [cible('On s’arrête à', 7, 5, 10)])],
  hit: [decompte('Total des cartes')],
  yams: [{ id: 'yams', nom: 'La feuille complète', moteur: 'yams', camps: 'solo', fixe: {}, options: [] }],
  mariokart: [manches('Points par course', {}, [o('tours', 'Nombre de courses', [[4, '4'], [8, '8'], [12, '12'], [0, 'Sans limite']])])],
  palet: [{ ...echanges('Mène par mène', { pas: 6 }, [cible('On gagne à', 12, 15, 11)]), id: 'menes' }],
  cornhole: [{ ...echanges('Manche par manche', { pas: 12 }, [cible('On gagne à', 21, 11, 15)]), id: 'menes' }],
  airhockey: [echanges('But par but', {}, [cible('On gagne à', 7, 5, 10), gagnantes(1, 2)])],
  brasdefer: [echanges('Manche par manche', {}, [cible('Manches gagnantes', 2, 1, 3)])],
  basket: [echanges('Panier par panier', { pas: 3 }, [cible('On gagne à', 21, 11, 0)])],
  foot5: [echanges('But par but', {}, [cible('On s’arrête à', 0, 5, 10)])],
  volley: [echanges('Point par point', { cible: 25, ecart: 2, service: 'gagnant' }, [gagnantes(2, 1, 3)])],
  kubb: [echanges('Partie par partie', {}, [cible('Parties gagnantes', 2, 1, 3)])],
  tiralacorde: [echanges('Manche par manche', {}, [cible('Manches gagnantes', 2, 1, 3)])],
  squash: [echanges('Point par point', { cible: 11, ecart: 2, service: 'gagnant' }, [gagnantes(3, 1, 2)])],
  pickleball: [echanges('Point par point', { cible: 11, ecart: 2 }, [gagnantes(2, 1, 3)])],
  echecs: [echanges('Partie par partie', {}, [cible('Parties gagnantes', 1, 2, 3, 5)])],
  dames: [echanges('Partie par partie', {}, [cible('Parties gagnantes', 1, 2, 3, 5)])],
  millebornes: [manches('Points par manche', {}, [cible('On gagne à', 5000, 1000, 0)], 'choix')],
  smash: [manches('Victoires', {}, [cible('On gagne à', 3, 1, 5)])],
  streetfighter: [echanges('Combat par combat', {}, [cible('Combats gagnants', 2, 1, 3, 5)])],
  rocketleague: [echanges('But par but', {}, [cible('On s’arrête à', 0, 3, 5)])],
  course: [course('km')],
  relais: [course('km', 'deux')],
  velo: [course('kmh')],
  natation: [course('100m')],
  orientation: [course('km', 'choix')],
  kahoot: [decompte('Points du Kahoot')],
  quiz: [manches('Points par manche', {}, [cible('On gagne à', 0, 10, 20, 50)], 'choix')],
  blindtest: [manches('Points par manche', {}, [cible('On gagne à', 0, 10, 20, 50)], 'choix')],
  gouts: [manches('Bonnes réponses par manche', {}, [o('tours', 'Nombre de manches', [[0, 'Sans limite'], [1, '1'], [2, '2'], [3, '3']])], 'choix')],
  jeudepiste: [course(null, 'choix')],
  cuisine: [decompte('Goût', 'Présentation', 'Originalité')],
  karaoke: [manches('Notes par chanson', {}, [o('tours', 'Nombre de chansons', [[0, 'Sans limite'], [1, '1'], [3, '3'], [5, '5']])], 'choix')],
  foot: [echanges('But par but', {}, [gagnantes(1, 2)])],
}

/** Options finales d'une partie : valeurs fixes, valeurs par défaut, puis choix de la personne. */
export const optionsDe = (compteur, choisies = {}) => ({
  ...compteur.fixe, ...Object.fromEntries(compteur.options.map((x) => [x.cle, choisies[x.cle] ?? x.defaut])),
})
