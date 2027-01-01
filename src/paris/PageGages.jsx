import { Btn, PageTitle } from '../ui/atomes.jsx'
import { ListeGages } from './ListeGages.jsx'

/** La liste où se tirent les gages surprises. */
export function PageGages({ app }) {
  return (
    <div className="page">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Les gages</PageTitle>
      <p className="discret">Avant une partie, choisis « Un gage surprise » : à la fin, l’app en tire un ici pour le dernier.</p>
      <ListeGages app={app} />
    </div>
  )
}
