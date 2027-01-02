// Ce qu'une personne a gagné dans le groupe ouvert, pour ses badges. Pur et testé.
import { phraseAnnuel } from '../annee/regles.js'
import { nomSaison } from '../classements/saison.js'
import { dateCourte } from '../noyau/temps.js'
import { etatOlympiade, premiers } from '../olympiades/calcul.js'
import { anneesDuJeu, gagnants } from '../palmares/calcul.js'
import { vainqueurs } from '../pronos/calcul.js'
import { afficherValeur } from '../records/valeurs.js'
import { depuisQuand, titresDe } from '../titres/titres.js'

const CARTON = 3 // objectifs fixés au moins, pour qu'une année pleine compte

/** userId : qui regarde ; les objectifs d'un pote sont ceux qu'il partage dans ce groupe.
 * → { titres, saisons, olympiades, objectifs, cartons, records } : [{ cle, le, titre, texte, vers, groupeId }], du plus ancien au plus récent. saisons : celles du classement du groupe, des jeux (palmarès compris) et des pronos foot. Sans date connue, le : null. */
export function gagnesDansGroupe({ groupe, donnees, joueurId, userId }) {
  const aMoi = (ids) => ids.includes(joueurId)
  const jeux = groupe.disciplines.filter((d) => d.mode === 'match')
  const trophee = (cle, titre, texte, vers, le = null) => ({ cle, le, titre, texte, vers, groupeId: groupe.id })
  const nomJeu = (id) => groupe.disciplines.find((d) => d.id === id)?.nom ?? 'Jeu'
  const compte = groupe.joueurs.find((j) => j.id === joueurId)?.user_id
  const objectifs = donnees.annuels.filter((o) => compte && o.user_id === compte && (compte === userId || o.groupes.includes(groupe.id)))
  const parReussite = (a, b) => new Date(a.le) - new Date(b.le)
  const pleines = [...new Set(objectifs.map((o) => o.annee))].map((annee) => objectifs.filter((o) => o.annee === annee)).filter((l) => l.length >= CARTON && l.every((o) => o.atteint_le))
  return {
    objectifs: objectifs.filter((o) => o.atteint_le).map((o) => trophee(o.id, phraseAnnuel(o), null, ['annee', { annee: o.annee }], o.atteint_le)).sort(parReussite),
    cartons: pleines.map((l) => trophee(`carton-${l[0].annee}`, String(l[0].annee), `${l.length} objectifs sur ${l.length}`, ['annee', { annee: l[0].annee }], l.map((o) => o.atteint_le).sort((a, b) => new Date(a) - new Date(b)).at(-1))).sort(parReussite),
    records: donnees.historique.filter((h) => h.en_cours && h.joueur_id === joueurId).flatMap((h) => {
      const record = groupe.disciplines.find((d) => d.id === h.discipline_id && !d.archivee)
      return record ? [trophee(h.id, record.nom, afficherValeur(h.valeur, record), ['fiche', { id: record.id }], h.realise_le)] : []
    }).sort(parReussite),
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
