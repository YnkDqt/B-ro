// « Chacun pour soi » (jeux de société, fléchettes…) : chaque joueur a une place, ex æquo possibles à n'importe
// quel rang, y compris la première. Pur et testé.

/**
 * Places choisies → rangs de compétition : deux premiers ex æquo donnent 1, 1, puis 3.
 * @param {{ joueur: string, place: number }[]} places
 */
export function rangsDeCompetition(places) {
  return places.map((p) => 1 + places.filter((q) => q.place < p.place).length)
}

export function campsDepuisPlaces(places) {
  const rangs = rangsDeCompetition(places)
  return places.map((p, i) => ({ joueurs: [p.joueur], rang: rangs[i], score: p.score ?? null }))
}

export function erreurPlaces(places) {
  if (places.length < 2) return 'Il faut au moins 2 joueurs.'
  if (places.length > 20) return '20 joueurs au plus.'
  if (places.some((p) => !p.joueur)) return 'Choisis chaque joueur.'
  if (new Set(places.map((p) => p.joueur)).size !== places.length) return 'Un joueur est en double.'
  return null
}

/** Résultat chargé → places (pour corriger). */
export function placesDe(resultat) {
  return [...resultat.camps].sort((a, b) => a.numero - b.numero)
    .map((c) => ({ joueur: c.camp_joueurs[0]?.joueur_id ?? '', place: c.rang, score: c.score }))
}

/** Libellé d'un rang : « 1er », « 2e », avec « ex æquo » si partagé. */
export function texteRang(rang, partage) {
  return `${rang === 1 ? '1er' : `${rang}e`}${partage ? ' ex æquo' : ''}`
}
