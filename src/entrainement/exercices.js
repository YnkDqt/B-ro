// Les exercices en solo, par jeu. Pur et testé. En ajouter un ne demande pas de SQL : la clé est libre (lettres, chiffres, tirets).
import { JEUX, THEMES } from '../jeux/catalogue.js'

const entier = (v) => Math.round(v).toLocaleString('fr-FR')
const compte = (un, plusieurs = `${un}s`) => (v) => `${entier(v)} ${Math.round(v) > 1 ? plusieurs : un}`
const PAR_DOUBLE = 3

// mesure : ce qu'on cherche à améliorer ; sens et affichage compris. type : la saisie et le déroulé (voir regles.js).
const enMoinsDe = (un) => ({ sens: 'min', mesure: (e) => e.fleches, afficher: compte(un) })
const auScore = (un, sens = 'max') => ({ sens, mesure: (e) => e.score, afficher: compte(un) })
const auPourcentage = { sens: 'max', mesure: (e) => (e.touches / e.fleches) * 100, afficher: (v) => `${Math.round(v)}\u00a0%` }

const x01 = (depart, aide) => ({ nom: String(depart), aide, type: 'x01', depart, ...enMoinsDe('fléchette') })
const partie = (nom, aide, moteur, suite) => ({ nom, aide, type: 'partie', moteur, ...suite })
/** n essais, réussis ou non. */
const essais = (nom, aide, n = 10) => ({ nom, aide, type: 'essais', n, ...auPourcentage })
/** On joue, puis on écrit son score. */
const aEcrire = (nom, aide, un, question) => ({ nom, aide, type: 'score', question, ...auScore(un) })
const pistes = (n) => ({ nom: `${n} pistes`, aide: 'Le moins de coups possible sur tout le parcours.', type: 'pistes', n, ...auScore('coup', 'min') })

const PAR_JEU = {
  flechettes: {
    501: x01(501, 'Finis sur un double, en le moins de fléchettes possible.'),
    301: x01(301, 'Pareil, en plus court.'),
    horloge: { nom: 'Le tour du cadran', aide: 'De 1 à 20 dans l’ordre, puis le bull. Compte tes fléchettes.', type: 'cadran', ...enMoinsDe('fléchette') },
    doubles: { nom: 'Les doubles', aide: `${PAR_DOUBLE} fléchettes sur chaque double, bull compris.`, type: 'doubles', n: PAR_DOUBLE, ...auPourcentage },
  },
  bowling: { bowling: partie('Une partie', '10 carreaux, comme en vrai. L’app compte les strikes et les spares.', 'bowling', auScore('point')) },
  yams: { yams: partie('Une feuille', 'Remplis les 13 cases, et bats ton total.', 'yams', auScore('point')) },
  molkky: { molkky: partie('50 pile', 'Arrive à 50 en le moins de lancers possible. Trois ratés de suite, c’est perdu.', 'molkky', enMoinsDe('lancer')) },
  petanque: {
    'petanque-tir': essais('Le tir', '10 boules sur une boule placée à 7 mètres. Touchée, c’est réussi.'),
    'petanque-point': essais('Le point', '10 boules à moins de 50 cm du cochonnet.'),
  },
  basket: {
    'basket-francs': essais('Lancers francs', '10 tirs depuis la ligne.'),
    'basket-suite': aEcrire('Paniers d’affilée', 'Jusqu’au premier raté.', 'panier', 'Combien de paniers d’affilée ?'),
  },
  foot5: {
    'foot-jongles': aEcrire('Jongles', 'Sans que le ballon touche par terre.', 'jongle', 'Combien de jongles ?'),
    'foot-tirs': essais('Tirs au but', '10 tirs. Choisis ton coin avant.'),
  },
  tennis: { 'tennis-service': essais('Le service', '10 premières balles dans le carré.') },
  pingpong: {
    'pingpong-service': essais('Le service', '10 services dans un coin de la table, choisi avant.'),
    'pingpong-mur': aEcrire('Échanges d’affilée', 'Contre un mur ou la table relevée.', 'échange', 'Combien d’échanges d’affilée ?'),
  },
  badminton: { 'badminton-jongles': aEcrire('Jongles', 'Le volant ne touche pas le sol.', 'jongle', 'Combien de jongles ?') },
  volley: { 'volley-jongles': aEcrire('Passes d’affilée', 'En passe haute ou en manchette, seul avec le ballon.', 'passe', 'Combien de passes d’affilée ?') },
  billard: {
    'billard-suite': aEcrire('Boules d’affilée', 'Jusqu’au premier raté.', 'boule', 'Combien de boules d’affilée ?'),
    'billard-coup': essais('Le même coup', 'Replace les boules, et retente ton coup 10 fois.'),
  },
  palet: { palet: essais('12 palets', 'Combien restent sur la planche ?', 12) },
  cornhole: { cornhole: essais('12 sacs', 'Combien dans le trou ?', 12) },
  minigolf: { 'minigolf-9': pistes(9), 'minigolf-18': pistes(18) },
  flipper: { flipper: aEcrire('Une partie', 'Joue, puis écris ton score.', 'point', 'Ton score ?') },
  tetris: { tetris: aEcrire('Une partie', 'Joue, puis écris ton score.', 'point', 'Ton score ?') },
}

/** Tous les exercices, par clé : c'est la clé qui va en base. */
export const EXERCICES = Object.fromEntries(Object.entries(PAR_JEU).flatMap(([jeu, liste]) => Object.entries(liste).map(([id, x]) => [id, { ...x, jeu }])))

/** Les exercices d'un jeu de l'app : [[clé, exercice]], vide s'il n'y en a pas. */
export const exercicesDe = (jeu) => Object.entries(PAR_JEU[jeu] ?? {})

/** Les jeux à travailler seul, le dernier travaillé d'abord : [{ cle, nom, couleur, nb }]. entrainements : du plus ancien au plus récent. */
export function jeuxEnSolo(entrainements) {
  const jeux = entrainements.map((e) => EXERCICES[e.genre]?.jeu)
  return JEUX.filter((j) => PAR_JEU[j.cle])
    .map((j) => ({ cle: j.cle, nom: j.nom, couleur: THEMES.find((t) => t.nom === j.famille).couleur, nb: jeux.filter((x) => x === j.cle).length }))
    .sort((a, b) => jeux.lastIndexOf(b.cle) - jeux.lastIndexOf(a.cle))
}
