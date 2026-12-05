import { useState } from 'react'
import { Btn, Empty } from '../ui/atomes.jsx'
import { ModaleCreerGroupe, ModaleRejoindre } from './ModalesGroupe.jsx'

/** Premier pas : créer son groupe ou en rejoindre un. */
export function SansGroupe({ onChange }) {
  const [modale, setModale] = useState(null)
  const fini = () => { setModale(null); onChange() }
  return (
    <>
      <Empty titre="Aucun groupe" texte="Crée ton groupe et invite tes amis, ou rejoins un groupe avec le lien qu’on t’a envoyé."
        action={(
          <div className="rangee">
            <Btn variante="primaire" onClick={() => setModale('creer')}>Créer un groupe</Btn>
            <Btn onClick={() => setModale('rejoindre')}>J’ai un code</Btn>
          </div>
        )} />
      <ModaleCreerGroupe ouvert={modale === 'creer'} onFermer={() => setModale(null)} onFini={fini} />
      <ModaleRejoindre ouvert={modale === 'rejoindre'} onFermer={() => setModale(null)} onFini={fini} />
    </>
  )
}
