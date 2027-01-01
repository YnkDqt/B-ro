// Le bilan de l'année d'un groupe. Pur et testé.
import { campsDe, vainqueurs } from '../resultats/regles.js'

const MIN_REGULIER = 5
const ajouter = (carte, cle, n = 1) => carte.set(cle, (carte.get(cle) ?? 0) + n)

/** Les premiers, ex æquo compris : { ids, nb } ; null si personne n'a rien. */
function sommet(carte) {
  const nb = Math.max(0, ...carte.values())
  return nb > 0 ? { ids: [...carte.keys()].filter((k) => carte.get(k) === nb), nb } : null
}
const anneeDe = (date) => new Date(date).getFullYear()

/**
 * resultats : matchs confirmés de l'année. Chaque prix vaut null quand il n'y a rien à dire.
 * duel : { a, b, gagnesA, gagnesB, nb }, deux joueurs qui se sont affrontés au moins deux fois ; regulier : meilleur pourcentage, à partir de 5 matchs.
 * parJeu : qui a gagné le plus dans chaque jeu, le plus joué d'abord ; tenus : les records tels qu'ils étaient à la fin de l'année.
 */
export function bilanAnnee({ resultats, historique, annuels, champions, groupeId, annee }) {
  const parJeu = new Map()
  const [jeux, matchs, victoires, suites, series, jours, duels, rois] = Array.from({ length: 8 }, () => new Map())
  for (const r of [...resultats].sort((x, y) => new Date(x.joue_le) - new Date(y.joue_le))) {
    const camps = campsDe(r)
    const gagnants = vainqueurs(camps)
    ajouter(jeux, r.discipline_id)
    if (!parJeu.has(r.discipline_id)) parJeu.set(r.discipline_id, new Map())
    ajouter(jours, new Date(r.joue_le).toDateString())
    for (const c of camps) {
      for (const id of c.joueurs) {
        ajouter(matchs, id)
        if (gagnants.includes(c)) {
          ajouter(victoires, id)
          ajouter(parJeu.get(r.discipline_id), id)
        }
        suites.set(id, gagnants.includes(c) ? (suites.get(id) ?? 0) + 1 : 0)
        series.set(id, Math.max(series.get(id) ?? 0, suites.get(id)))
      }
    }
    if (camps.length === 2) {
      for (const x of camps[0].joueurs) {
        for (const y of camps[1].joueurs) {
          const [a, b] = [x, y].sort()
          const d = duels.get(`${a} ${b}`) ?? { a, b, gagnesA: 0, gagnesB: 0, nb: 0 }
          d.nb += 1
          if (gagnants.length) d[gagnants[0].joueurs.includes(a) ? 'gagnesA' : 'gagnesB'] += 1
          duels.set(`${a} ${b}`, d)
        }
      }
    }
  }
  const pourcentages = new Map([...matchs].filter(([, n]) => n >= MIN_REGULIER).map(([id, n]) => [id, Math.round(((victoires.get(id) ?? 0) / n) * 100)]))
  const records = historique.filter((h) => anneeDe(h.realise_le) === annee)
  for (const h of records) ajouter(rois, h.joueur_id)
  // L'historique va du dernier record saisi au premier : le premier trouvé de chaque discipline est celui qui tenait à la fin de l'année.
  const tenus = historique.filter((h, i) => anneeDe(h.realise_le) <= annee && !historique.slice(0, i).some((x) => x.discipline_id === h.discipline_id && anneeDe(x.realise_le) <= annee))
  const objectifs = annuels.filter((o) => o.annee === annee && o.groupes.includes(groupeId))
  const duel = [...duels.values()].reduce((haut, d) => (d.nb > (haut?.nb ?? 1) ? d : haut), null)
  const serie = sommet(series)
  return {
    matchs: resultats.length, jeu: sommet(jeux), assidu: sommet(matchs), vainqueur: sommet(victoires), regulier: sommet(pourcentages),
    serie: serie?.nb > 1 ? serie : null, jour: sommet(jours), duel,
    records: records.length, roi: sommet(rois), tenus,
    parJeu: [...parJeu].map(([discipline_id, gagnes]) => ({ discipline_id, nb: jeux.get(discipline_id), premier: sommet(gagnes) })).filter((j) => j.premier).sort((a, b) => b.nb - a.nb),
    objectifs: { nb: objectifs.length, tenus: objectifs.filter((o) => o.atteint_le).length },
    champions: champions.filter((c) => Number(c.saison.slice(0, 4)) === annee),
  }
}

/** L'année dont l'accueil propose le bilan : du 15 décembre au 31 janvier, sinon null. */
export function anneeDuBilan(maintenant = new Date()) {
  if (maintenant.getMonth() === 11 && maintenant.getDate() >= 15) return maintenant.getFullYear()
  return maintenant.getMonth() === 0 ? maintenant.getFullYear() - 1 : null
}
