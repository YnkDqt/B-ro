// Tout ce que la voix sait dire aux fléchettes, en anglais comme un arbitre. Chaque phrase a un identifiant, qui est aussi le nom de son fichier son.
// Une phrase ajoutée ou changée ici se refabrique avec scripts/voix (voir son LISEZMOI). Pur et testé.

/** Au moins une fléchette ratée dans le tour. */
export const PIQUES = [
  'You are terrible!', 'Very bad!', 'That was shit!', 'Quit this sport!', 'My grandma throws better!', 'Are your eyes even open?',
  'The board is over there, mate!', 'That is pathetic!', 'Embarrassing!', 'Have you tried bowling?', 'The wall says ouch!', 'Give the darts to someone else!',
  'Were you aiming at the neighbours?', 'Absolute rubbish!', 'Even the dart is ashamed!', 'Drink less! Or drink more!', 'Who taught you that?',
  'That was painful to watch!', 'Nice throw. Wrong planet!', 'Please, stop!', 'Did you throw that with your foot?', 'The board feels very safe!',
  'I have seen better from a toddler!', 'Delete the app!', 'You had one job!', 'What the hell was that?', 'Somebody call a doctor!', 'Shameful!',
]
/** Les trois ratées. */
export const PIRES = [
  'Three darts, three misses. Go home!', 'Zero! Like your talent!', 'Nothing! Absolutely nothing! Sell your darts!', 'Three misses! Buy the wall a drink!',
  'I am a machine, and I am embarrassed for you!', 'That was the worst turn in the history of darts!', 'Congratulations! You missed everything!', 'Holy shit, that was bad!',
]
/** Un gros tour, à partir de 140. */
export const BRAVOS = [
  'What a visit!', 'Oh, that is beautiful!', 'Magnificent darts!', 'On fire!', 'Unbelievable!', 'Absolutely sensational!', 'The crowd goes wild!', 'Somebody stop this player!',
]

const FIXES = {
  debut: 'Game on!', rien: 'No score!', trop: 'Busted!', manche: 'Game shot, and the leg!', match: 'Game shot, and the match!',
}

const UNITES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const DIZAINES = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

/** 140 → « one hundred and forty ». De 1 à 199. */
export function enLettres(n) {
  if (n >= 100) return `one hundred${n > 100 ? ` and ${enLettres(n - 100)}` : ''}`
  if (n < 20) return UNITES[n]
  return DIZAINES[Math.floor(n / 10)] + (n % 10 ? `-${UNITES[n % 10]}` : '')
}

const majuscule = (t) => t[0].toUpperCase() + t.slice(1)
const LISTES = { pique: PIQUES, pire: PIRES, bravo: BRAVOS }

/** Identifiant → texte. s-60 : un score ; r-40 : ce qu'il faut pour finir ; m-3 : des marques au cricket ; pique-4 : la 5e pique ; ou une clé de FIXES. */
export function texteDe(id) {
  const [genre, n] = id.split('-')
  if (genre === 's') return `${majuscule(enLettres(Number(n)))}!`
  if (genre === 'r') return `You require ${enLettres(Number(n))}.`
  if (genre === 'm') return `${majuscule(enLettres(Number(n)))} mark${Number(n) > 1 ? 's' : ''}!`
  return LISTES[genre]?.[Number(n)] ?? FIXES[genre]
}

/** Les scores possibles avec trois fléchettes. */
const IMPOSSIBLES = [163, 166, 169, 172, 173, 175, 176, 178, 179]
const suite = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** Tous les identifiants, pour fabriquer les sons. */
export const TOUS = [
  ...Object.keys(FIXES), ...suite(1, 180).filter((n) => !IMPOSSIBLES.includes(n)).map((n) => `s-${n}`), ...suite(1, 170).map((n) => `r-${n}`), ...suite(1, 9).map((n) => `m-${n}`),
  ...Object.entries(LISTES).flatMap(([genre, l]) => l.map((_, i) => `${genre}-${i}`)),
]
