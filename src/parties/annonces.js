// Ce que l'arbitre annonce aux fléchettes à la fin d'un tour. Renvoie des identifiants de phrases.js, jamais de texte. Pur et testé.
import { finirAvec } from './moteurs/flechettes.js'

const GROS = 100
const ENORME = 140
const MAX = 180
const MARQUES_FORTES = 5

/** Ce qu'il reste au suivant pour finir ce tour-ci : « You require 40 ». Rien s'il ne peut pas. */
function appel({ options, apres }) {
  const { reste } = apres.camps[apres.tour]
  return reste <= 170 && finirAvec(reste, options.sortie !== 'simple') ? [`r-${reste}`] : []
}

function x01(tour, volee, [v, m]) {
  const { avant, apres } = tour
  const [a, b] = [avant.camps[avant.tour], apres.camps[avant.tour]]
  if (b.total !== a.total + v * m) return { score: ['trop'], suite: appel(tour), public: 'oh' }
  if (apres.fini) return { score: ['match'], suite: [], public: 'folie' }
  if (b.manches > a.manches) return { score: ['manche'], suite: [], public: 'ouais' }
  const points = volee.reduce((t, [n, k]) => t + n * k, 0)
  return {
    score: [points ? `s-${points}` : 'rien'], suite: appel(tour), bravo: points >= ENORME && points < MAX,
    public: points === MAX ? 'folie' : points >= GROS ? 'ouais' : null,
  }
}

function cricket({ apres }, volee) {
  if (apres.fini) return { score: ['match'], suite: [], public: 'folie' }
  const marques = volee.reduce((t, [v, m]) => t + (v ? m : 0), 0)
  return { score: [marques ? `m-${marques}` : 'rien'], suite: [], public: marques === 9 ? 'folie' : marques >= MARQUES_FORTES ? 'ouais' : null }
}

/**
 * Fin de tour : { score, mot, suite, public } ; null si le tour continue. mot : la phrase à tirer au hasard ('pique', 'pire', 'bravo' ou null) ; public : 'ouais', 'folie', 'oh' ou null.
 * avant et apres : états du moteur autour de la dernière fléchette ; coup : cette fléchette ; options : celles de la partie.
 */
export function finDeTour(tour) {
  const { moteur, avant, apres, coup } = tour
  if (!coup.d || (apres.volee.length > 0 && !apres.fini)) return null
  const volee = [...avant.volee, coup.d]
  const rates = volee.filter(([v]) => v === 0).length
  const dit = moteur === 'x01' ? x01(tour, volee, coup.d) : cricket(tour, volee)
  const mot = apres.fini ? null : rates === 3 ? 'pire' : rates > 0 ? 'pique' : dit.bravo ? 'bravo' : null
  return { score: dit.score, mot, suite: dit.suite, public: rates === 3 ? 'oh' : dit.public }
}

/** Tire au hasard sans remise un nombre de 0 à nb - 1 : tous passent avant qu'un revienne, et jamais deux fois le même de suite. */
export function tirage(nb, hasard = Math.random) {
  let reste = []
  let dernier = null
  return () => {
    if (reste.length === 0) reste = Array.from({ length: nb }, (_, i) => i)
    const choix = reste.filter((n) => n !== dernier)
    dernier = choix[Math.floor(hasard() * choix.length)]
    reste = reste.filter((n) => n !== dernier)
    return dernier
  }
}
