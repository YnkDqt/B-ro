import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { fermerSoiree } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, ConfirmDialog, Erreur } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { lignesBilan, soireeAffichee } from './bilan.js'

/** Soirée en cours, ou son bilan dans les 12 h qui suivent. Rien sinon. */
export function CarteSoiree({ app }) {
  const { groupe, moi, donnees, recharger } = app
  const { soiree, bilan } = donnees
  const [fermer, setFermer] = useState(false)
  const [erreur, setErreur] = useState(null)
  const etat = soireeAffichee(soiree)
  if (!etat) return null
  const nom = nommer(groupe, moi.id, 'Toi')

  async function terminer() {
    const { erreur: err } = await fermerSoiree(soiree.id)
    setFermer(false)
    setErreur(messageErreur(err))
    recharger()
  }

  return (
    <Card titre={etat === 'ouverte' ? `${soiree.nom}, c’est en cours` : `${soiree.nom}, le bilan`}>
      {bilan.length === 0 && <p className="discret">Aucun match compté {etat === 'ouverte' ? 'pour l’instant' : 'ce soir-là'}.</p>}
      {lignesBilan(bilan).map((l) => (
        <div key={l.joueur_id} className="ligne">
          <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, l.joueur_id))} />
          <b className="ligne__libelle">{nom(l.joueur_id)}</b>
          <span>{l.victoires} victoire{l.victoires > 1 ? 's' : ''} sur {l.matchs}</span>
        </div>
      ))}
      <Erreur>{erreur}</Erreur>
      {etat === 'ouverte' && <Btn onClick={() => setFermer(true)}>Terminer la soirée</Btn>}
      <ConfirmDialog ouvert={fermer} titre="Terminer la soirée ?" libelleConfirmer="Terminer"
        texte="Les matchs notés ensuite ne compteront plus dans son bilan." onConfirmer={terminer} onAnnuler={() => setFermer(false)} />
    </Card>
  )
}
