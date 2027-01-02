import { enumerer, nommer } from '../groupes/joueurs.js'
import { surUneSaison } from '../jeux/catalogue.js'
import { carteAnnee } from '../partage/cartes.js'
import { Btn } from '../ui/atomes.jsx'
import { anneesDuJeu, gagnants, suite } from './calcul.js'
import { Champions } from './Champions.jsx'

/** Sur la page d'un jeu : ses champions, année par année, et de quoi remonter le temps. */
export function AnneesDuJeu({ jeu, app, vise }) {
  const { groupe, moi, userId, donnees, allerA } = app
  const annees = anneesDuJeu(donnees.annees, donnees.resultats, jeu, donnees.saisons)
  const ecrire = !groupe.archive_le
  const proprietaire = groupe.membres.some((m) => m.user_id === userId && m.role === 'proprietaire')
  const ouvrir = (annee) => allerA('anneePassee', { jeu, noms: annees.map((a) => a.nom), annee })
  const nom = nommer(groupe, moi.id)
  return (
    <>
      {annees.length > 0 && (
        <Champions app={app} vise={vise} onAjouter={ecrire ? () => ouvrir() : null} lignes={annees.map((a) => ({
          id: a.id, nom: a.nom, gagnants: gagnants(a), texte: suite(a, nom, enumerer), carte: carteAnnee(jeu, a, groupe),
          onCorriger: ecrire && !a.match && (proprietaire || a.cree_par === userId) ? () => ouvrir(a) : null,
        }))} />
      )}
      {ecrire && !annees.length && <Btn variante={surUneSaison(jeu) ? 'secondaire' : 'lien'} onClick={() => ouvrir()}>Ajouter une année passée</Btn>}
    </>
  )
}
