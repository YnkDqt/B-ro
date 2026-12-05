// Valeurs de performance : temps en secondes (le plus petit gagne) ou points (le plus grand gagne). Pur et testé.

/** Lit « 21:48 », « 1:02:03 », « 9,58 » (temps) ou « 184 320 000 » (points). null si illisible. */
export function lireValeur(texte, unite) {
  const t = String(texte ?? '').trim().replace(/\s/g, '').replace(',', '.')
  if (!t) return null
  if (unite === 'points') return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null
  const parties = t.split(':')
  if (parties.length > 3 || parties.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null
  const nombres = parties.map(Number)
  if (nombres.slice(1).some((n) => n >= 60)) return null
  return nombres.reduce((total, n) => total * 60 + n, 0)
}

const deux = (n) => String(n).padStart(2, '0')

/** Affichage : « 21:48 », « 1:02:03 », « 9,58 s » ; points groupés par milliers. */
export function afficherValeur(valeur, unite) {
  const v = Number(valeur)
  if (unite === 'points') return v.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')
  if (v < 60) return `${String(Math.round(v * 100) / 100).replace('.', ',')} s`
  const entier = Math.floor(v)
  const decimales = Math.round((v - entier) * 100)
  const h = Math.floor(entier / 3600)
  const m = Math.floor((entier % 3600) / 60)
  const s = entier % 60
  const base = h ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`
  return decimales ? `${base},${deux(decimales)}` : base
}

export const aideSaisie = (unite) => (unite === 'temps' ? 'Minutes:secondes, ou h:mm:ss. Exemple : 21:48' : 'Nombre, par exemple 184320000')
