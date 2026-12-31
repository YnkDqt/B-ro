// Ce que la voix dit aux fléchettes à la fin d'un tour, en anglais comme un arbitre. Pur et testé.

/** Au moins une fléchette ratée dans le tour. */
export const PIQUES = [
  'You are terrible.', 'Very bad.', 'That was shit.', 'Quit this sport.', 'My grandma throws better.', 'Are your eyes even open?',
  'The board is over there, mate.', 'Pathetic.', 'Embarrassing.', 'Have you tried bowling?', 'The wall says ouch.', 'Give the darts to someone else.',
  'Were you aiming at the neighbours?', 'Absolute rubbish.', 'Even the dart is ashamed.', 'Drink less. Or drink more.', 'Who taught you that?',
  'That was painful to watch.', 'Nice throw. Wrong planet.', 'Please stop.', 'Did you throw that with your foot?', 'The board feels very safe.',
  'I have seen better from a toddler.', 'Delete the app.', 'You had one job.', 'What the hell was that?', 'Somebody call a doctor.', 'Shameful.',
]
/** Les trois ratées. */
export const PIRES = [
  'Three darts, three misses. Go home.', 'Zero. Like your talent.', 'Nothing. Absolutely nothing. Sell your darts.', 'Three misses. Buy the wall a drink.',
  'I am a machine, and I am embarrassed for you.', 'That was the worst turn in the history of darts.', 'Congratulations, you missed everything.', 'Holy shit, that was bad.',
]

/** Le score du tour. avant et apres : états du moteur autour de la dernière fléchette d. */
function score({ moteur, avant, apres, volee, d }) {
  const [a, b] = [avant.camps[avant.tour], apres.camps[avant.tour]]
  if (moteur === 'x01') {
    if (b.total !== a.total + d[0] * d[1]) return 'Bust! No score.'
    if (apres.fini) return 'Game shot, and the match!'
    if (b.manches > a.manches) return 'Game shot!'
    const points = volee.reduce((t, [v, m]) => t + v * m, 0)
    return points ? `${points}!` : 'No score.'
  }
  if (apres.fini) return 'Game over. We have a winner!'
  const touches = volee.reduce((t, [v, m]) => t + (v ? m : 0), 0)
  if (!touches) return 'No score.'
  return `${touches} mark${touches > 1 ? 's' : ''}${b.points ? `. ${b.points} points` : ''}.`
}

/** Fin de tour : { score, rates }, rates étant le nombre de fléchettes ratées ; null si le tour continue. coup : la fléchette qui vient d'être jouée. */
export function finDeTour({ moteur, avant, apres, coup }) {
  if (!coup.d || (apres.volee.length > 0 && !apres.fini)) return null
  const volee = [...avant.volee, coup.d]
  return { score: score({ moteur, avant, apres, volee, d: coup.d }), rates: volee.filter(([v]) => v === 0).length }
}

/** Tire au hasard sans remise : toutes les phrases passent avant qu'une revienne, et jamais deux fois la même de suite. */
export function tirage(phrases, hasard = Math.random) {
  let reste = []
  let derniere = null
  return () => {
    if (reste.length === 0) reste = [...phrases]
    const choix = reste.filter((p) => p !== derniere)
    derniere = choix[Math.floor(hasard() * choix.length)]
    reste = reste.filter((p) => p !== derniere)
    return derniere
  }
}
