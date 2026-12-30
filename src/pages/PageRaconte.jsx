import { useState } from 'react'
import { ModaleSoiree } from '../resultats/ModaleSoiree.jsx'
import { Btn, PageTitle } from '../ui/atomes.jsx'

/** Le bouton + : jouer en comptant, ou raconter ce qui vient de se passer. */
export function PageRaconte({ app }) {
  const { allerA, retour, donnees } = app
  const [soiree, setSoiree] = useState(false)
  const enCours = donnees.soiree && !donnees.soiree.fin
  return (
    <div className="raconte">
      <PageTitle action={<Btn onClick={retour}>Fermer</Btn>}>Alors ?</PageTitle>
      <button type="button" className="raconte__carte raconte__carte--direct" onClick={() => allerA('jeux')}>
        <span className="gros">On joue</span><span>Compter les points en direct, lire les règles</span>
      </button>
      <button type="button" className="raconte__carte raconte__carte--match" onClick={() => allerA('match')}>
        <span className="gros">On a joué</span><span>Noter qui a gagné</span>
      </button>
      <button type="button" className="raconte__carte raconte__carte--record" onClick={() => allerA('record')}>
        <span className="gros">J’ai fait un record</span><span>Course à pied, pompes, flipper, n’importe quoi</span>
      </button>
      <div className="raconte__duo">
        <button type="button" className="raconte__carte" onClick={() => allerA('defi')}><span className="gros">Je défie quelqu’un</span></button>
        <button type="button" className="raconte__carte" onClick={() => allerA('pari')}><span className="gros">On parie</span></button>
      </div>
      {!enCours && <Btn onClick={() => setSoiree(true)}>Lancer une soirée</Btn>}
      <ModaleSoiree ouvert={soiree} groupe={app.groupe} onFermer={() => setSoiree(false)} onLancee={() => { app.recharger(); allerA('accueil') }} />
    </div>
  )
}
