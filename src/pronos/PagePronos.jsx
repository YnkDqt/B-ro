import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { lirePronos } from '../noyau/base-pronos.js'
import { Btn, Empty, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { champions, etatSaison, pluriel, vainqueurs } from './calcul.js'
import { CartePronos } from './CartePronos.jsx'

/** Les pronos foot du groupe : la saison en cours, les champions, toutes les années. */
export function PagePronos({ app }) {
  const { groupe, moi, donnees, allerA, retour } = app
  const nom = nommer(groupe, moi.id, 'Toi')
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
        <section className="pile">
          <h2>Les champions</h2>
          <div>
            {champions(donnees.pronos).map((c) => (
              <div key={c.joueur} className="ligne ligne--haute">
                <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, c.joueur))} />
                <span className="ligne__libelle"><b>{nom(c.joueur)}</b><small className="discret">{enumerer(c.annees)}</small></span>
                <span className="fort">{pluriel(c.annees.length, 'titre')}</span>
              </div>
            ))}
          </div>
          <h2>Année par année</h2>
          <div>
            {finies.map((s) => (
              <button key={s.id} type="button" className="ligne ligne--haute" onClick={() => allerA('saisonPronos', { id: s.id })}>
                <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, vainqueurs(s)[0]))} />
                <span className="ligne__libelle"><b>{s.nom}</b><small className="discret">{vainqueurs(s).length ? enumerer(vainqueurs(s).map(nom)) : 'Personne'}</small></span>
                <span className="lien">Voir</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {ecrire && <Btn onClick={() => allerA('palmares')}>Ajouter une année passée</Btn>}
    </div>
  )
}
