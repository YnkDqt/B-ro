// « Il y a un an » : le meilleur souvenir parmi ce qui s'est passé à quelques jours près. Pur et testé.

/** Une photo d'abord, puis le jour le plus proche. → { genre, element } ou null. anniversaire : { matchs, marques }. */
export function choisirSouvenir({ matchs, marques }, maintenant = new Date()) {
  const jour = new Date(maintenant)
  jour.setFullYear(jour.getFullYear() - 1)
  const distance = (d) => Math.abs(new Date(d) - jour)
  return [
    ...matchs.map((m) => ({ genre: 'match', element: m, photo: Boolean(m.photo_chemin), ecart: distance(m.joue_le) })),
    ...marques.map((p) => ({ genre: 'marque', element: { ...p, saisi_le: p.realise_le }, photo: false, ecart: distance(p.realise_le) })),
  ].sort((a, b) => Number(b.photo) - Number(a.photo) || a.ecart - b.ecart)[0] ?? null
}
