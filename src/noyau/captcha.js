// Cloudflare Turnstile : chargement du script (une seule fois) et clé de site.
// Clé de site Cloudflare Turnstile : publique (ce n'est pas un secret). Absente : pas de captcha (développement).
export const CLE_SITE = import.meta.env.VITE_TURNSTILE_SITE_KEY
export const captchaActif = Boolean(CLE_SITE)

let chargement = null
export function chargerTurnstile() {
  chargement ??= new Promise((ok, ko) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => ok(window.turnstile)
    script.onerror = () => { chargement = null; ko(new Error('turnstile')) }
    document.head.appendChild(script)
  })
  return chargement
}

