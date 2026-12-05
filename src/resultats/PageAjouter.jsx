import { useState } from 'react'
import { saisirResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { SaisiePerformance } from '../records/SaisiePerformance.jsx'
import { PageTitle, Tuile } from '../ui/atomes.jsx'
import { Saisie } from './Saisie.jsx'

export function PageAjouter({ groupe, userId, donnees, allerA }) {
  const avecPerf = groupe.disciplines.some((d) => d.mode === 'performance' && !d.archivee)
  const [type, setType] = useState('match')
  const fini = () => { donnees.recharger(); allerA('fil') }

  async function valider(disciplineId, camps) {
    const { erreur } = await saisirResultat(groupe.id, disciplineId, camps)
    if (erreur) return messageErreur(erreur)
    fini()
    return null
  }
  return (
    <div className="pile">
      <PageTitle>Ajouter</PageTitle>
      {avecPerf && (
        <div className="choix" role="group" aria-label="Type">
          <Tuile titre="Un match" actif={type === 'match'} onClick={() => setType('match')} />
          <Tuile titre="Une performance" actif={type === 'performance'} onClick={() => setType('performance')} />
        </div>
      )}
      {type === 'match' ? (
        <Saisie groupe={groupe} userId={userId} resultats={donnees.resultats} elo={donnees.elo} onValider={valider} />
      ) : (
        <SaisiePerformance groupe={groupe} userId={userId} onFini={fini} />
      )}
    </div>
  )
}
