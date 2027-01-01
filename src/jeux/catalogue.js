// Les jeux que l'app connaît : nom, famille, compteurs, règles. Pur et testé.
import { cleNom } from '../records/catalogue.js'
import { COMPTEURS, COMPTEURS_LIBRES } from './compteurs.js'
import { convient, FICHES } from './fiches.js'
import { REGLES } from './regles.js'
import { REGLES_EN_LIGNE } from './regles-en-ligne.js'

const jeu = (cle, nom, famille, alias = []) => ({ cle, nom, famille, noms: [nom, ...alias].map(cleNom), compteurs: COMPTEURS[cle] ?? [], ...FICHES[cle], ...REGLES[cle], ...REGLES_EN_LIGNE[cle] })
export const JEUX = [
  jeu('belote', 'Belote', 'Cartes et société', ['coinche', 'contree', 'belote coinchee']),
  jeu('tarot', 'Tarot', 'Cartes et société'),
  jeu('uno', 'Uno', 'Cartes et société'),
  jeu('skyjo', 'Skyjo', 'Cartes et société'),
  jeu('sixquiprend', '6 qui prend', 'Cartes et société', ['six qui prend']),
  jeu('septwonders', '7 Wonders', 'Cartes et société', ['7 wonder', 'seven wonders']),
  jeu('citadelles', 'Citadelles', 'Cartes et société', ['citadelle']),
  jeu('pilipili', 'Pili Pili', 'Cartes et société'),
  jeu('ttmc', 'TTMC', 'Cartes et société', ['tu te mets combien', 'tu te mets combien ?']),
  jeu('timebomb', 'Time Bomb', 'Cartes et société', ['timebomb']),
  jeu('hit', 'Hit !', 'Cartes et société', ['hit', 'hit!']),
  jeu('yams', 'Yams', 'Cartes et société', ['yahtzee', 'yam', 'yam\'s']),
  jeu('monopoly', 'Monopoly', 'Cartes et société'),
  jeu('poker', 'Poker', 'Cartes et société', ['texas hold\'em']),
  jeu('president', 'Président', 'Cartes et société', ['trou du cul', 'le president']),
  jeu('rami', 'Rami', 'Cartes et société'),
  jeu('loupgarou', 'Loup-garou', 'Cartes et société', ['loups-garous', 'loup garou']),
  jeu('timesup', 'Time’s Up', 'Cartes et société', ['time\'s up', 'times up']),
  jeu('perudo', 'Perudo', 'Cartes et société', ['liar\'s dice', 'dudo']),
  jeu('codenames', 'Codenames', 'Cartes et société'),
  jeu('dixit', 'Dixit', 'Cartes et société'),
  jeu('catan', 'Catan', 'Cartes et société', ['les colons de catane']),
  jeu('risk', 'Risk', 'Cartes et société'),
  jeu('cluedo', 'Cluedo', 'Cartes et société'),
  jeu('trivial', 'Trivial Pursuit', 'Cartes et société'),
  jeu('scrabble', 'Scrabble', 'Cartes et société'),
  jeu('echecs', 'Échecs', 'Cartes et société', ['chess']),
  jeu('dames', 'Dames', 'Cartes et société'),
  jeu('millebornes', 'Mille bornes', 'Cartes et société', ['1000 bornes']),
  jeu('aventuriers', 'Les Aventuriers du rail', 'Cartes et société', ['ticket to ride']),
  jeu('dobble', 'Dobble', 'Cartes et société'),
  jeu('junglespeed', 'Jungle Speed', 'Cartes et société'),
  jeu('flechettes', 'Fléchettes', 'Au bar', ['darts', '501', '301', 'cricket']),
  jeu('babyfoot', 'Babyfoot', 'Au bar', ['baby', 'baby-foot', 'baby foot']),
  jeu('billard', 'Billard', 'Au bar', ['blackball', '8 pool', 'billard anglais']),
  jeu('bowling', 'Bowling', 'Au bar'),
  jeu('flipper', 'Flipper', 'Au bar', ['pinball']),
  jeu('palet', 'Palet', 'Au bar', ['palets', 'palet breton']),
  jeu('quatrevingtun', '421', 'Au bar', ['quatre cent vingt et un', '4 2 1']),
  jeu('beerpong', 'Beer pong', 'Au bar', ['bière-pong']),
  jeu('airhockey', 'Air hockey', 'Au bar', ['air-hockey']),
  jeu('brasdefer', 'Bras de fer', 'Au bar'),
  jeu('course', 'Course', 'Dehors', ['course a pied', 'running', 'footing', 'trail', 'marathon', 'semi-marathon']),
  jeu('relais', 'Course de relais', 'Dehors', ['relais']),
  jeu('velo', 'Course à vélo', 'Dehors', ['velo', 'vtt', 'cyclisme']),
  jeu('natation', 'Natation', 'Dehors', ['nage', 'course de natation']),
  jeu('orientation', 'Course d’orientation', 'Dehors', ['course d\'orientation', 'orientation']),
  jeu('petanque', 'Pétanque', 'Dehors', ['boules']),
  jeu('molkky', 'Mölkky', 'Dehors', ['molky', 'mollky']),
  jeu('minigolf', 'Mini-golf', 'Dehors', ['minigolf', 'mini golf']),
  jeu('frisbee', 'Frisbee', 'Dehors', ['ultimate']),
  jeu('basket', 'Basket', 'Dehors', ['3x3']),
  jeu('foot5', 'Foot', 'Dehors', ['five', 'foot a 5']),
  jeu('volley', 'Volley', 'Dehors', ['beach volley', 'volleyball']),
  jeu('kubb', 'Kubb', 'Dehors'),
  jeu('cornhole', 'Cornhole', 'Dehors'),
  jeu('croquet', 'Croquet', 'Dehors'),
  jeu('tiralacorde', 'Tir à la corde', 'Dehors'),
  jeu('pingpong', 'Ping-pong', 'Raquettes', ['ping pong', 'pingpong', 'tennis de table']),
  jeu('badminton', 'Badminton', 'Raquettes', ['bad']),
  jeu('tennis', 'Tennis', 'Raquettes'),
  jeu('padel', 'Padel', 'Raquettes'),
  jeu('squash', 'Squash', 'Raquettes'),
  jeu('pickleball', 'Pickleball', 'Raquettes'),
  jeu('plage', 'Raquettes de plage', 'Raquettes', ['beach tennis']),
  jeu('mariokart', 'Mario Kart', 'Console', ['mk8', 'mario kart 8']),
  jeu('foot', 'Foot sur console', 'Console', ['fifa', 'fc', 'pes', 'ea fc', 'ea sports fc']),
  jeu('smash', 'Smash Bros', 'Console', ['smash', 'super smash bros']),
  jeu('marioparty', 'Mario Party', 'Console'),
  jeu('streetfighter', 'Street Fighter', 'Console', ['sf6']),
  jeu('rocketleague', 'Rocket League', 'Console'),
  jeu('justdance', 'Just Dance', 'Console'),
  jeu('wiisports', 'Wii Sports', 'Console'),
  jeu('tetris', 'Tetris', 'Console'),
  jeu('overcooked', 'Overcooked', 'Console'),
  jeu('kahoot', 'Kahoot', 'Concours', ['kahoot!', 'kahoot !']),
  jeu('quiz', 'Quiz maison', 'Concours', ['quiz', 'quizz']),
  jeu('blindtest', 'Blind test', 'Concours', ['blindtest', 'blind-test']),
  jeu('gouts', 'Goûts et odeurs', 'Concours', ['gouts', 'odeurs', 'degustation a l\'aveugle']),
  jeu('jeudepiste', 'Jeu de piste', 'Concours', ['chasse au tresor', 'rallye']),
  jeu('cuisine', 'Concours de cuisine', 'Concours', ['top chef', 'un diner presque parfait']),
  jeu('karaoke', 'Karaoké', 'Concours'),
  jeu('cde', 'Championnat des Étoiles', 'En ligne', ['le championnat des etoiles', 'cde']),
  jeu('mpp', 'Mon Petit Prono', 'En ligne', ['mpp', 'monpetitprono']),
  jeu('mpg', 'Mon Petit Gazon', 'En ligne', ['mpg', 'monpetitgazon']),
  jeu('fantasyligue1', 'Fantasy Ligue 1', 'En ligne', ['fantasy l1']),
  jeu('fpl', 'Fantasy Premier League', 'En ligne', ['fpl']),
  jeu('geoguessr', 'GeoGuessr', 'En ligne', ['geoguesser']),
  jeu('garticphone', 'Gartic Phone', 'En ligne', ['gartic']),
  jeu('skribbl', 'Skribbl', 'En ligne', ['skribbl.io', 'skribblio']),
  jeu('amongus', 'Among Us', 'En ligne'),
  jeu('clashroyale', 'Clash Royale', 'En ligne'),
  jeu('brawlstars', 'Brawl Stars', 'En ligne'),
  jeu('fortnite', 'Fortnite', 'En ligne'),
]

/** Les thèmes de la bibliothèque, dans l'ordre, et leur couleur (une clé de ui/couleurs.js). « Autres » : les jeux écrits par le groupe. */
export const THEMES = [
  { nom: 'Cartes et société', couleur: 'violet' }, { nom: 'Au bar', couleur: 'jaune' }, { nom: 'Dehors', couleur: 'vert' },
  { nom: 'Concours', couleur: 'citron' }, { nom: 'Raquettes', couleur: 'bleu' },
  { nom: 'Console', couleur: 'rose' }, { nom: 'En ligne', couleur: 'corail' }, { nom: 'Autres', couleur: 'turquoise' },
]

const ANIMABLES = ['gouts', 'quiz', 'blindtest', 'karaoke', 'cuisine']
/** Les jeux où quelqu'un pose les questions ou note les autres sans jouer. */
export const jeuxAnimables = (jeux) => ANIMABLES.flatMap((cle) => jeux.filter((j) => modeleDe(j)?.cle === cle))

/** Jeux rangés par thème, ceux du groupe d'abord : [{ nom, couleur, jeux }], sans thème vide. */
export const parTheme = (jeux) => THEMES.map((t) => ({ ...t, jeux: jeux.filter((j) => (modeleDe(j)?.famille ?? 'Autres') === t.nom) })).filter((t) => t.jeux.length)

/** Fiche de l'app pour un jeu du groupe (même renommé, grâce à modele), ou null. */
export const modeleDe = (discipline) =>
  JEUX.find((j) => (discipline.modele ? j.cle === discipline.modele : j.noms.includes(cleNom(discipline.nom)))) ?? null

/** Un jeu qui dure une saison ou une compétition, ailleurs (pronos, équipe de rêve) : ici, on n'en note que le classement. */
export const surUneSaison = (jeu) => modeleDe(jeu)?.minutes === 'saison'

/** Une course : le score est un temps, le plus court gagne. */
export const enTemps = (jeu) => Boolean(jeu) && modeleDe(jeu)?.compteurs[0]?.moteur === 'chrono'

/** Ses compteurs, puis les libres (jamais pour une course : des points s'y liraient comme un temps). */
export function compteursDe(modele) {
  const siens = modele?.compteurs ?? []
  if (siens[0]?.moteur === 'chrono') return siens
  return [...siens, ...COMPTEURS_LIBRES.filter((c) => c.moteur !== siens[0]?.moteur)]
}

/** Jeux du groupe (dernier joué d'abord), puis ceux que l'app connaît et que le groupe n'a pas encore. idee : pas encore en base. */
export function tousLesJeux(disciplines, resultats) {
  const dernier = (id) => resultats.find((r) => r.discipline_id === id)?.joue_le ?? ''
  const matchs = disciplines.filter((d) => d.mode === 'match')
  const connus = new Set(matchs.map((d) => modeleDe(d)?.cle))
  const pris = new Set(disciplines.map((d) => cleNom(d.nom)))
  return [
    ...matchs.filter((d) => !d.archivee)
      .sort((a, b) => (dernier(a.id) === dernier(b.id) ? a.nom.localeCompare(b.nom, 'fr') : dernier(a.id) < dernier(b.id) ? 1 : -1)),
    ...JEUX.filter((j) => !connus.has(j.cle) && !pris.has(cleNom(j.nom))).map((j) => ({ id: `idee:${j.cle}`, nom: j.nom, modele: j.cle, idee: true })),
  ]
}

/** Jeux correspondant à une recherche : nom, autres noms, famille. */
export function chercherJeux(jeux, texte) {
  const t = cleNom(texte)
  return jeux.filter((j) => { const m = modeleDe(j); return [j.nom, ...(m?.noms ?? []), m?.famille ?? ''].some((n) => cleNom(n).includes(t)) })
}

/** Jeux qui vont pour ce nombre de joueurs et cette durée. filtre : { nombre, duree }, null si peu importe. */
export const quiConviennent = (jeux, filtre) => jeux.filter((j) => convient(modeleDe(j), filtre))

/** Un jeu par son identifiant ; une idée devenue un vrai jeu entre-temps se retrouve quand même. */
export function trouverJeu(disciplines, resultats, id) {
  const jeux = tousLesJeux(disciplines, resultats)
  return jeux.find((j) => j.id === id) ?? jeux.find((j) => `idee:${modeleDe(j)?.cle}` === id)
}
