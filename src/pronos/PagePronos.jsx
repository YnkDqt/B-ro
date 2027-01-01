import { lirePronos } from '../noyau/base-pronos.js'
import { Champions } from '../palmares/Champions.jsx'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { etatSaison, vainqueurs } from './calcul.js'
import { CartePronos } from './CartePronos.jsx'

/** Les pronos foot du groupe : la saison en cours, les champions, toutes les années. params.champions : s'ouvre sur eux. */
export function PagePronos({ app, params }) {
  const { groupe, donnees, allerA, retour } = app
  const encours = donnees.pronos.filter((s) => etatSaison(s) !== 'finie')
  const finies = donnees.pronos.filter((s) => etatSaison(s) === 'finie')
  const ecrire = !groupe.archive_le
  const derniere = donnees.pronos.find((s) => s.limite)
  // Les équipes corrigées l'an dernier servent de départ ; sans réseau, celles de l'app.
  const lancer = async () => allerA('lancerPronos', { modele: derniere && (await lirePronos(derniere.id)).data })
  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Pronos foot</PageTitle>
      {encours.map((s) => <CartePronos key={s.id} saison={s} app={app} />)}
      {!encours.length && <Empty titre="Qui voit le plus juste ?" texte="Une fois par an, chacun écrit ses classements, ses visions et ses cracks. Personne ne voit ceux des autres avant la date limite." />}
      {ecrire && <Btn variante={encours.length ? 'secondaire' : 'primaire'} onClick={lancer}>Lancer une saison</Btn>}
      {finies.length > 0 && (
        <Champions app={app} vise={params.champions} onAjouter={ecrire ? () => allerA('palmares') : null} lignes={finies.map((s) => ({ id: s.id, nom: s.nom, gagnants: vainqueurs(s), onOuvrir: () => allerA('saisonPronos', { id: s.id }) }))} />
      )}
      {ecrire && !finies.length && <Btn onClick={() => allerA('palmares')}>Ajouter une année passée</Btn>}
    </div>
  )
}
