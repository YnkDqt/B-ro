import { Btn, PageTitle } from '../ui/atomes.jsx'

const LIENS = [
  { page: 'bande', nom: 'La bande', texte: 'Ajouter, inviter, retirer quelqu’un' },
  { page: 'reglerJeux', nom: 'Les jeux', texte: 'Ajouter, renommer, retirer, vos règles' },
  { page: 'reglerRecords', nom: 'Records et catégories', texte: 'Créer, renommer, déplacer, retirer' },
  { page: 'objectifs', nom: 'Objectifs à points', texte: 'Des points en plus dans la saison' },
  { page: 'groupe', nom: 'Mes groupes', texte: 'Changer, créer, archiver, refaire une édition' },
  { page: 'profil', nom: 'Toi', texte: 'Pseudo, couleur, photo, notifications, thème' },
]

/** Tout ce qui se règle, au même endroit. */
export function PageReglages({ app }) {
  return (
    <div className="page page--large">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Réglages</PageTitle>
      <div className="grille">{LIENS.map((l) => (
        <button key={l.page} type="button" className="reglage" onClick={() => app.allerA(l.page)}>
          <span><b className="fort">{l.nom}</b><span className="discret">{l.texte}</span></span>
        </button>
      ))}</div>
    </div>
  )
}
