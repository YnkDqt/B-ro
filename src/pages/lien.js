// Où mène une notification : « /?groupe=…&page=…&id=… ». Pur et testé. Tout ce qui n'est pas attendu est ignoré.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** → { groupeId, page, params }, ou null. revanche : le bouton de la notification, qui mène droit au défi ou à « Je vais le battre ». */
export function lireLien(adresse) {
  const champs = new URLSearchParams(String(adresse ?? '').split('?')[1] ?? '')
  const uuid = (nom) => (UUID.test(champs.get(nom) ?? '') ? champs.get(nom) : undefined)
  const [groupeId, id, cible] = ['groupe', 'id', 'cible'].map(uuid)
  const revanche = champs.has('revanche')
  const genre = champs.get('genre')
  if (!groupeId || !id) return null
  const vers = {
    fiche: () => ({ page: 'fiche', params: revanche ? { id, revanche } : { id } }),
    jeu: () => (revanche && cible ? { page: 'defi', params: { cible, quoi: id } } : { page: 'jeu', params: { id, ...(cible && { cible }) } }),
    journal: () => (['match', 'marque'].includes(genre) ? { page: 'journal', params: { ouvrir: { genre, id } } } : null),
  }[champs.get('page')]?.()
  return vers ? { groupeId, ...vers } : null
}
