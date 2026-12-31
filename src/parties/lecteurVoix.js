// Joue les annonces enregistrées (public/voix) l'une après l'autre, avec le public par-dessus. Sons gardés en mémoire tant que l'app est ouverte.
const VERSION = 1 // à monter quand les sons sont refabriqués : les téléphones gardent les anciens un mois
const PAUSE = 0.06
const VOLUME_PUBLIC = 0.55

let contexte = null
let numero = 0
let encours = []
const sons = new Map()

/** Vrai si l'appareil sait jouer les sons. À appeler dans un geste : c'est lui qui autorise le son. */
export function reveiller() {
  if (!window.AudioContext) return false
  contexte ??= new AudioContext()
  if (contexte.state !== 'running') contexte.resume().catch(() => {})
  return true
}

async function lire(chemin) {
  const reponse = await fetch(`/voix/${chemin}.mp3?v=${VERSION}`)
  if (!reponse.ok) throw new Error(`son ${reponse.status}`)
  return contexte.decodeAudioData(await reponse.arrayBuffer())
}

function charger(chemin) {
  if (!sons.has(chemin)) {
    const son = lire(chemin)
    son.catch(() => sons.delete(chemin)) // on réessaiera
    sons.set(chemin, son)
  }
  return sons.get(chemin)
}

export function preparer(chemins) {
  if (reveiller()) chemins.forEach((c) => { charger(c).catch(() => {}) })
}

export function taire() {
  numero += 1
  encours.forEach((s) => s.stop())
  encours = []
}

function lancer(son, quand, volume) {
  const source = contexte.createBufferSource()
  const gain = contexte.createGain()
  source.buffer = son
  gain.gain.value = volume
  source.connect(gain).connect(contexte.destination)
  source.start(quand)
  encours.push(source)
}

/** Joue phrases (chemins) à la suite ; foule (chemin ou null) part sur la fin de la première. Coupe l'annonce d'avant. Rejette si un son manque. */
export async function jouer(phrases, foule = null) {
  taire()
  const moi = numero
  if (!reveiller()) throw new Error('pas de son')
  const [cris, ...dites] = await Promise.all([foule && charger(foule).catch(() => null), ...phrases.map(charger)])
  if (moi !== numero) return
  let t = contexte.currentTime + 0.02
  dites.forEach((son, i) => {
    lancer(son, t, 1)
    if (i === 0 && cris) lancer(cris, t + son.duration * 0.6, VOLUME_PUBLIC)
    t += son.duration + PAUSE
  })
}
