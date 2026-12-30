// Valeurs de record : temps en secondes, ou nombre avec une unité libre. Pur et testé.

/** « 61 », « 9,58 », « 18 432 000 » → nombre positif, ou null. */
export function lireNombre(texte) {
  const t = String(texte ?? '').replace(/\s/g, '').replace(',', '.')
  const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : 0
  return n > 0 ? n : null
}

/** Champs de saisie { h, m, s } ou { n } → valeur enregistrée, ou null si rien n'est rempli ou si c'est illisible. */
export function valeurSaisie(champs, unite) {
  if (unite === 'points') return lireNombre(champs.n)
  const parties = [[champs.h, 3600], [champs.m, 60], [champs.s, 1]].filter(([t]) => String(t ?? '').trim() !== '')
  if (parties.some(([t]) => !/^\d+([.,]\d+)?$/.test(t.trim()))) return null
  const total = parties.reduce((somme, [t, poids]) => somme + Number(t.trim().replace(',', '.')) * poids, 0)
  return total > 0 ? Math.round(total * 1000) / 1000 : null
}

const deux = (n) => String(n).padStart(2, '0')

/** Affichage : « 21:48 », « 1:02:03 », « 9,58 s » ; « 31 m », nombres groupés par milliers. */
export function afficherValeur(valeur, { unite, suffixe } = {}) {
  const v = Number(valeur)
  if (unite === 'points') return `${v.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, '\u202f')}${suffixe ? `\u00a0${suffixe}` : ''}`
  if (v < 60) return `${String(Math.round(v * 100) / 100).replace('.', ',')}\u00a0s`
  const entier = Math.floor(v)
  const decimales = Math.round((v - entier) * 100)
  const h = Math.floor(entier / 3600)
  const m = Math.floor((entier % 3600) / 60)
  const s = entier % 60
  const base = h ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`
  return decimales ? `${base},${deux(decimales)}` : base
}

/** Vrai si a fait mieux que b pour ce record. */
export const bat = (a, b, sens) => (sens === 'min' ? Number(a) < Number(b) : Number(a) > Number(b))
