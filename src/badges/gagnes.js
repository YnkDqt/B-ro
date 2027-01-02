// Ce qu'une personne a gagné dans le groupe ouvert, pour ses badges. Pur et testé.
import { nomSaison } from '../classements/saison.js'
import { dateCourte } from '../noyau/temps.js'
import { etatOlympiade, premiers } from '../olympiades/calcul.js'
import { anneesDuJeu, gagnants } from '../palmares/calcul.js'
import { vainqueurs } from '../pronos/calcul.js'
import { depuisQuand, titresDe } from '../titres/titres.js'

/** → { titres, saisons, olympiades } : [{ cle, le, titre, texte, vers, groupeId }], du plus ancien au plus récent. saisons : celles du classement du groupe, des jeux (palmarès compris) et des pronos foot. Sans date connue, le : null. */
export function gagnesDansGroupe({ groupe, donnees, joueurId }) {
  const aMoi = (ids) => ids.includes(joueurId)
  const jeux = groupe.disciplines.filter((d) => d.mode === 'match')
  const trophee = (cle, titre, texte, vers, le = null) => ({ cle, le, titre, texte, vers, groupeId: groupe.id })
  const nomJeu = (id) => groupe.disciplines.find((d) => d.id === id)?.nom ?? 'Jeu'
  return {
    titres: titresDe(donnees.titres, joueurId).map((t) => trophee(t.discipline_id, nomJeu(t.discipline_id), `Tenu ${depuisQuand(t, dateCourte(t.depuis))}`, ['jeu', { id: t.discipline_id }])),
    saisons: [
      ...donnees.champions.filter((c) => c.joueur_id === joueurId).map((c) => trophee(`saison-${c.saison}`, 'Classement du groupe', nomSaison(groupe.saison, c.saison), ['classement', {}])).reverse(),
      ...jeux.flatMap((j) => anneesDuJeu(donnees.annees, donnees.resultats, j, donnees.saisons).filter((a) => aMoi(gagnants(a))).map((a) => trophee(a.id, j.nom, a.nom, ['jeu', { id: j.id }])).reverse()),
      ...donnees.pronos.filter((s) => aMoi(vainqueurs(s))).map((s) => trophee(s.id, 'Pronos foot', s.nom, ['saisonPronos', { id: s.id }])).reverse(),
    ],
    olympiades: donnees.olympiades.filter((o) => o.close_le && aMoi(premiers(etatOlympiade(o).individuel).map((l) => l.joueur)))
      .map((o) => trophee(o.id, o.nom, null, ['programme', { id: o.id }], o.fin)).sort((a, b) => new Date(a.le) - new Date(b.le)),
  }
}
