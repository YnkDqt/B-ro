// Lien d'invitation : https://…/?invitation=CODE. Pur et testé.
const PARAM = 'invitation'

export function lienInvitation(origine, code) {
  return `${origine}/?${PARAM}=${encodeURIComponent(code)}`
}

export const texteInvitation = (groupe, joueur) => (joueur
  ? `${joueur.nom}, tes matchs t’attendent dans « ${groupe.nom} » sur B/ro` : `Rejoins « ${groupe.nom} » sur B/ro`)

/** Ouvre WhatsApp (appli ou site) avec le message prêt ; la personne choisit à qui l'envoyer. */
export const lienWhatsApp = (texte, lien) => `https://wa.me/?text=${encodeURIComponent(`${texte} : ${lien}`)}`

/** Code lu dans la barre d'adresse (« ?invitation=… »), normalisé, ou null. */
export function lireCodeInvitation(recherche) {
  const brut = new URLSearchParams(recherche).get(PARAM)
  return normaliserCode(brut)
}

/** Accepte un code tapé ou un lien collé. */
export function normaliserCode(texte) {
  const t = String(texte ?? '').trim()
  const dansLien = t.match(/[?&]invitation=([^&#\s]+)/)
  const code = (dansLien ? decodeURIComponent(dansLien[1]) : t).replace(/[^0-9a-z]/gi, '').toUpperCase()
  return code.length >= 6 ? code : null
}
