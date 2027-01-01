// Valeurs de record : temps en secondes, ou nombre avec une unité libre. Pur et testé.

/** « 61 », « 9,58 », « 18 432 000 » → nombre positif, ou null. */
export function lireNombre(texte) {
  const t = String(texte ?? '').replace(/\s/g, '').replace(',', '.')
  const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : 0
  return n > 0 ? n : null
}

/** Trail et rando : la distance, plus 1 km par 100 m de montée. La base fait le même calcul. */
export const UNITE_TRAIL = 'km-effort'
export const estTrail = ({ unite, suffixe } = {}) => unite === 'points' && String(suffixe ?? '').trim().toLowerCase() === UNITE_TRAIL

/** { h, m, s } → secondes, ou null si rien n'est rempli ou si c'est illisible. */
function tempsSaisi({ h, m, s }) {
  const parties = [[h, 3600], [m, 60], [s, 1]].filter(([t]) => rempli(t))
  if (parties.some(([t]) => !/^\d+([.,]\d+)?$/.test(t.trim()))) return null
  const total = parties.reduce((somme, [t, poids]) => somme + Number(t.trim().replace(',', '.')) * poids, 0)
  return total > 0 ? Math.round(total * 1000) / 1000 : null
}

/** Un temps tapé chiffre par chiffre, comme sur un minuteur : « 5230 » → « 52:30 », « 10233 » → « 1:02:33 ». */
export function tempsTape(texte) {
  const c = texte.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6)
  if (!c) return ''
  const [s, m, h] = [c.slice(-2), c.slice(-4, -2), c.slice(0, -4)]
  return h ? `${h}:${m}:${s}` : `${m || '0'}:${s.padStart(2, '0')}`
}

/** « 52:30 », « 1:02:33 » → secondes, ou null si c'est vide ou impossible (52:80). */
export function lireTemps(texte) {
  const [s, m = 0, h = 0] = texte.split(':').map(Number).reverse()
  return s > 59 || (h && m > 59) ? null : h * 3600 + m * 60 + s || null
}
const rempli = (t) => String(t ?? '').trim() !== ''

/**
 * Champs { km, deniv, h, m, s } → { valeur, distance_km, denivele_m, duree_s }, ou null si la distance manque ou si c'est illisible.
 * Dénivelé vide : tout plat. Temps vide : duree_s à null, il est facultatif.
 */
export function trailSaisi({ km, deniv, ...temps }) {
  const distance = lireNombre(km)
  const montee = String(deniv ?? '').replace(/\s/g, '') || '0'
  if (!distance || !/^\d+$/.test(montee)) return null
  const metres = Number(montee)
  const duree = Math.round(tempsSaisi(temps) ?? 0) || null
  if (!duree && Object.values(temps).some(rempli)) return null
  return { valeur: Math.round((distance + metres / 100) * 1000) / 1000, distance_km: distance, denivele_m: metres, duree_s: duree }
}

const nombre = (v) => Number(v).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, '\u202f')

/** « 41 km, 1 915 m D+ en 6:12:30 » pour une marque de trail (le temps s'il est noté), sinon null. */
export const detailTrail = (p) => (p?.distance_km
  ? `${nombre(p.distance_km)}\u00a0km, ${nombre(p.denivele_m)}\u00a0m\u00a0D+${p.duree_s ? ` en\u00a0${afficherValeur(p.duree_s, TEMPS)}` : ''}`
  : null)

const TEMPS = { unite: 'temps' }

/** Champs de saisie { h, m, s }, { n } ou { km, deniv } → valeur enregistrée, ou null si rien n'est rempli ou si c'est illisible. */
export function valeurSaisie(champs, record) {
  if (estTrail(record)) return trailSaisi(champs)?.valeur ?? null
  if (record.unite === 'points') return lireNombre(champs.n)
  return tempsSaisi(champs)
}

const deux = (n) => String(n).padStart(2, '0')

/** Affichage : « 21:48 », « 1:02:03 », « 9,58 s » ; « 31 m », nombres groupés par milliers. */
export function afficherValeur(valeur, { unite, suffixe } = {}) {
  const v = Number(valeur)
  if (unite === 'points') return `${nombre(v)}${suffixe ? `\u00a0${suffixe}` : ''}`
  if (v < 60) return `${String(Math.round(v * 100) / 100).replace('.', ',')}\u00a0s`
  const entier = Math.floor(v)
  const decimales = Math.round((v - entier) * 100)
  const h = Math.floor(entier / 3600)
  const m = Math.floor((entier % 3600) / 60)
  const s = entier % 60
  const base = h ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`
  return decimales ? `${base},${deux(decimales)}` : base
}

/** Vrai si la valeur a fait mieux que b pour ce record. */
export const bat = (a, b, sens) => (sens === 'min' ? Number(a) < Number(b) : Number(a) > Number(b))

const memeValeur = (a, b) => Number(a.valeur) === Number(b.valeur)
export const memeMarque = (a, b) => memeValeur(a, b) && (a.duree_s ?? null) === (b.duree_s ?? null)

/** Vrai si la marque a passe devant b : la valeur, puis à égalité le temps le plus court (sans temps, on est derrière). La base fait le même calcul. */
export const passeDevant = (a, b, sens) => bat(a.valeur, b.valeur, sens) || (memeValeur(a, b) && (a.duree_s ?? Infinity) < (b.duree_s ?? Infinity))

/** Ce qui sépare deux marques, écrit : la valeur, sinon le temps à effort égal. null si rien ne se compare. */
export function ecartEntre(a, b, record) {
  if (!memeValeur(a, b)) return afficherValeur(Math.round(Math.abs(a.valeur - b.valeur) * 1000) / 1000, record)
  return a.duree_s && b.duree_s && a.duree_s !== b.duree_s ? afficherValeur(Math.abs(a.duree_s - b.duree_s), TEMPS) : null
}
