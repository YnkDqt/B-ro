import { saisirResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { PageTitle } from '../ui/atomes.jsx'
import { Saisie } from './Saisie.jsx'

export function PageAjouter({ groupe, userId, donnees, allerA }) {
  async function valider(disciplineId, camps) {
    const { erreur } = await saisirResultat(groupe.id, disciplineId, camps)
    if (erreur) return messageErreur(erreur)
    donnees.recharger()
    allerA('fil')
    return null
  }
  return (
    <div className="pile">
      <PageTitle>Ajouter un résultat</PageTitle>
      <Saisie groupe={groupe} userId={userId} resultats={donnees.resultats} elo={donnees.elo} onValider={valider} />
    </div>
  )
}
