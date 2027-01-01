// La dernière page ouverte, pour y revenir quand le téléphone a fermé l'app (exception n° 3 au localStorage). Ni nom ni donnée : seulement la page et des identifiants.
import { PAGES, PAGE_DEPART, avecCadre } from './navigation.js'

const CLE = 'bro-page'
const DUREE = 60 * 60 * 1000
const EN_DIRECT = ['partie', 'concours'] // plein écran, mais on y revient : tout y est déjà enregistré

/** Vrai pour une page qu'on peut rouvrir telle quelle : pas un formulaire, et rien d'autre que des identifiants en paramètres. */
export const seRetient = (page, params) => PAGES.includes(page) && (avecCadre(page) || EN_DIRECT.includes(page)) && Object.values(params).every((v) => typeof v !== 'object')

/** Ce qui était retenu → { page, params }, ou null si c'est trop vieux, à un autre compte, illisible, ou l'accueil. */
export function relire(texte, userId, maintenant = Date.now()) {
  try {
    const { qui, page, params, quand } = JSON.parse(texte)
    return qui === userId && page !== PAGE_DEPART && maintenant - quand < DUREE && seRetient(page, params) ? { page, params } : null
  } catch { return null }
}

export function lirePage(userId) {
  try { return relire(localStorage.getItem(CLE), userId) } catch { return null /* navigation privée */ }
}
export function retenirPage(userId, { page, params }) {
  try { localStorage.setItem(CLE, JSON.stringify({ qui: userId, page, params, quand: Date.now() })) } catch { /* sans importance */ }
}
