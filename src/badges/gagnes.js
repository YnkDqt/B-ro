// Ce qu'une personne a gagné dans le groupe ouvert, pour ses badges. Pur et testé.
import { etatOlympiade, premiers } from '../olympiades/calcul.js'
import { anneesDuJeu, gagnants } from '../palmares/calcul.js'
import { vainqueurs } from '../pronos/calcul.js'
import { titresDe } from '../titres/titres.js'

/** → { titres, saisons, olympiades }. saisons : celles du classement du groupe, des jeux (palmarès compris) et des pronos foot. */
export function gagnesDansGroupe({ groupe, donnees, joueurId }) {
  const aMoi = (ids) => ids.includes(joueurId)
  const jeux = groupe.disciplines.filter((d) => d.mode === 'match')
  return {
    titres: titresDe(donnees.titres, joueurId).length,
    saisons: donnees.champions.filter((c) => c.joueur_id === joueurId).length
      + jeux.flatMap((j) => anneesDuJeu(donnees.annees, donnees.resultats, j, donnees.saisons)).filter((a) => aMoi(gagnants(a))).length
      + donnees.pronos.filter((s) => aMoi(vainqueurs(s))).length,
    olympiades: donnees.olympiades.filter((o) => o.close_le && aMoi(premiers(etatOlympiade(o).individuel).map((l) => l.joueur))).length,
  }
}
