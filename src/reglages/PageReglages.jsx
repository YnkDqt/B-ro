import { Btn, PageTitle } from '../ui/atomes.jsx'

const LIENS = [
  { page: 'bande', nom: 'La bande', texte: 'Ajouter, inviter, retirer quelqu’un' },
  { page: 'reglerJeux', nom: 'Les jeux', texte: 'Ajouter, renommer, vos règles, ranger' },
  { page: 'reglerRecords', nom: 'Records et catégories', texte: 'Créer, renommer, déplacer, ranger' },
  { page: 'objectifs', nom: 'Les objectifs', texte: 'Des points en plus dans la saison' },
  { page: 'groupe', nom: 'Le groupe', texte: 'Changer de groupe, le renommer, le quitter' },
  { page: 'profil', nom: 'Toi', texte: 'Pseudo, couleur, photo, notifications, thème' },
]

/** Tout ce qui se règle, au même endroit. */
export function PageReglages({ app }) {
  return (
    <div className="page">
      <PageTitle action={<Btn onClick={app.retour}>Retour</Btn>}>Réglages</PageTitle>
      {LIENS.map((l) => (
        <button key={l.page} type="button" className="reglage" onClick={() => app.allerA(l.page)}>
          <span><b className="fort">{l.nom}</b><span className="discret">{l.texte}</span></span>
        </button>
      ))}
    </div>
  )
}
