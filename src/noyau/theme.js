// Préférence de thème : seule donnée applicative gardée dans localStorage (exception n° 1).
const CLE = 'bro-theme'
export const THEMES = ['sombre', 'clair']

/** Thème à appliquer : choix enregistré s'il est valable, sinon celui du système. */
export function resoudreTheme(enregistre, systemeSombre) {
  if (THEMES.includes(enregistre)) return enregistre
  return systemeSombre ? 'sombre' : 'clair'
}

export function themeInitial() {
  let enregistre = null
  try { enregistre = localStorage.getItem(CLE) } catch { /* navigation privée */ }
  return resoudreTheme(enregistre, window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true)
}

export function appliquerTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'clair' ? '#f5f3fa' : '#15132b')
}

/** Choix explicite de la personne : appliqué et retenu. */
export function choisirTheme(theme) {
  appliquerTheme(theme)
  try { localStorage.setItem(CLE, theme) } catch { /* sans importance */ }
}
