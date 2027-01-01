import { Btn, PageTitle } from '../ui/atomes.jsx'
import { ListeObjectifs } from './ListeObjectifs.jsx'

/** Tous les objectifs du groupe, depuis les réglages. */
export function PageObjectifs({ app }) {
  return (
    <div className="page">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Objectifs à points</PageTitle>
      <p className="discret">Réussir un objectif ajoute ses points au classement, une fois par personne, avec une photo.</p>
      <ListeObjectifs app={app} titre={null} />
    </div>
  )
}
