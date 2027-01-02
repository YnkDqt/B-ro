// Ce qui n'est pas encore en base, gardé sur ce téléphone : une saisie commencée, ou les derniers points d'une partie (exception n° 4 au localStorage). Effacé une fois enregistré, et à la déconnexion.

const CLE = 'bro-brouillons'
const CLE_PARTIE = 'bro-partie-'
const DUREE = 24 * 60 * 60 * 1000
const MAX = 5

const memes = (a, b) => a.groupeId === b.groupeId && a.page === b.page && JSON.stringify(a.params) === JSON.stringify(b.params)

/** Les saisies encore valables de ce compte, la plus récente d'abord ; [] si c'est illisible. */
export function relire(texte, userId, maintenant = Date.now()) {
  try { return JSON.parse(texte).filter((b) => b.qui === userId && maintenant - b.quand < DUREE) } catch { return [] }
}
export const trouver = (liste, lieu) => liste.find((b) => memes(b, lieu)) ?? null
/** La liste avec cette saisie en tête. ouvert : la page est encore à l'écran, on y revient si le téléphone ferme l'app. */
export const ranger = (liste, brouillon) => [brouillon, ...liste.filter((b) => !memes(b, brouillon))].slice(0, MAX)
export const retirer = (liste, lieu) => liste.filter((b) => !memes(b, lieu))

const lireTout = (userId) => { try { return relire(localStorage.getItem(CLE), userId) } catch { return [] /* navigation privée */ } }
function ecrireTout(liste) {
  try {
    if (liste.length) localStorage.setItem(CLE, JSON.stringify(liste))
    else localStorage.removeItem(CLE)
  } catch { /* stockage plein ou interdit : on continue sans filet */ }
}

/** La saisie qui était à l'écran quand l'app s'est fermée, ou null. */
export const saisieOuverte = (userId) => lireTout(userId).find((b) => b.ouvert) ?? null

/** La saisie d'une page. lieu : { groupeId, page, params }. */
export function brouillonDe(userId, lieu) {
  let champs = trouver(lireTout(userId), lieu)?.champs ?? {}
  return {
    repris: Object.keys(champs).length > 0,
    a: (nom) => Object.hasOwn(champs, nom),
    lire: (nom) => champs[nom],
    /** null : plus rien à garder sous ce nom. */
    garder(nom, valeur) {
      champs = Object.fromEntries(Object.entries({ ...champs, [nom]: valeur }).filter(([, v]) => v !== null))
      const liste = lireTout(userId)
      ecrireTout(Object.keys(champs).length ? ranger(liste, { ...lieu, qui: userId, champs, quand: Date.now(), ouvert: true }) : retirer(liste, lieu))
    },
    /** La page arrive à l'écran (true) ou le quitte (false). */
    montrer(ouvert) {
      const liste = lireTout(userId)
      const b = trouver(liste, lieu)
      if (b && b.ouvert !== ouvert) ecrireTout(liste.map((x) => (x === b ? { ...b, ouvert } : x)))
    },
    oublier() {
      champs = {}
      ecrireTout(retirer(lireTout(userId), lieu))
    },
  }
}

/** Les points d'une partie pas encore partis : { version (de la base, quand on les a comptés), etat }. */
export function garderPartie(id, partie) {
  try { localStorage.setItem(CLE_PARTIE + id, JSON.stringify(partie)) } catch { /* sans filet */ }
}
export function partieGardee(id) {
  try { return JSON.parse(localStorage.getItem(CLE_PARTIE + id)) } catch { return null }
}
export function oublierPartie(id) {
  try { localStorage.removeItem(CLE_PARTIE + id) } catch { /* rien à oublier */ }
}

/** À la déconnexion : rien ne reste sur l'appareil. */
export function toutOublier() {
  try { for (const cle of Object.keys(localStorage)) if (cle === CLE || cle.startsWith(CLE_PARTIE)) localStorage.removeItem(cle) } catch { /* rien à oublier */ }
}
