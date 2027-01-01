import { anneeActive, aRappeler, miens } from '../annee/regles.js'
import { anneeDuBilan } from '../bilan/regles.js'
import { lignesSaison } from '../classements/lignes.js'
import { dureeDe } from '../classements/saison.js'
import { joueursActifs } from '../groupes/joueurs.js'
import { recordsParJoueur } from '../records/regles.js'
import { duelContre, rivalDe } from '../resultats/phrases.js'
import { nomTitre, titresDe } from '../titres/titres.js'
import { texteRang } from '../resultats/places.js'

const MATCHS_POUR_CLASSER = 3
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Où j'en suis, une ligne par sujet : chacune ouvre la page qui détaille. */
export function DansLeGroupe({ app }) {
  const { groupe, moi, userId, donnees, allerA } = app
  const saison = lignesSaison(donnees.saison)
  const place = saison.find((l) => l.joueur_id === moi.id)
  const joues = donnees.saison.find((s) => s.joueur_id === moi.id)?.nb ?? 0
  const tenus = recordsParJoueur(donnees.historique).find((r) => r.joueur_id === moi.id)?.nb ?? 0
  const annee = anneeActive(donnees.annuels)
  const objectifs = miens(donnees.annuels, userId, annee)
  const enCours = objectifs.filter((o) => !o.atteint_le)
  const rappel = aRappeler(enCours, donnees.avancees)
  const rival = rivalDe(donnees.duels, moi.id, joueursActifs(groupe, moi.id))
  const duel = rival && duelContre(donnees.duels, moi.id, rival.id)
  const bilan = donnees.resultats.length > 0 && anneeDuBilan()
  const titres = titresDe(donnees.titres, moi.id)
  const partage = place && saison.filter((l) => l.rang === place.rang).length > 1
  const ligne = (titre, detail, ...vers) => (
    <button key={titre} type="button" className="ligne ligne--haute" onClick={() => allerA(...vers)}>
      <span className="ligne__libelle"><b>{titre}</b><small className="discret">{detail}</small></span><span aria-hidden="true" className="chevron">›</span>
    </button>
  )
  return (
    <section className="accueil__section">
      <h2>Toi dans le groupe</h2>
      <div>
        {place ? ligne(`${texteRang(place.rang, partage)} sur ${saison.length} ${dureeDe(groupe.saison).quand}`, `${place.texte} points`, 'classement')
          : ligne('Pas encore classé', `Encore ${pluriel(Math.max(1, MATCHS_POUR_CLASSER - joues), 'match')} pour entrer au classement`, 'classement')}
        {ligne(tenus ? `${pluriel(tenus, 'record')} à ton nom` : 'Aucun record à ton nom', 'Tes records perso et tes chiffres', 'moi')}
        {titres.length > 0 && ligne(titres.length > 1 ? `${titres.length} titres de champion du monde` : nomTitre(titres[0]), titres.map((t) => groupe.disciplines.find((d) => d.id === t.discipline_id)?.nom).join(', '), ...(titres.length > 1 ? ['classement'] : ['jeu', { id: titres[0].discipline_id }]))}
        {rival && ligne(`Ton duel avec ${rival.nom}`, `${duel.gagnes} à ${duel.perdus}`, 'pote', { id: rival.id })}
        {ligne(`Objectifs ${annee}`, rappel ? `« ${rappel.nom} » : rien d’ajouté depuis un mois` : enCours.length ? `${enCours.length} en cours` : objectifs.length ? 'Tous tenus. Respect.' : 'À quoi tu t’engages ?', 'annee', { annee })}
        {ligne('Défis et paris', 'Ceux du groupe, en cours et passés', 'paris')}
        {bilan && ligne(`${groupe.nom} en ${bilan}`, 'Qui a tout gagné, le duel de l’année, vos records', 'bilan', { annee: bilan })}
      </div>
    </section>
  )
}
