import { enumerer, nommer } from '../groupes/joueurs.js'
import { surUneSaison } from '../jeux/catalogue.js'
import { Btn } from '../ui/atomes.jsx'
import { etatFin } from './calcul.js'

/** Sur la page d'un jeu : sa saison en cours, et de quoi la finir. */
export function BlocSaison({ saison: s, jeu, app }) {
  const { groupe, moi, userId, allerA } = app
  const ailleurs = surUneSaison(jeu)
  const regler = !groupe.archive_le && (s.cree_par === userId || groupe.role === 'proprietaire')
  const finir = (page) => allerA(page, { jeu: page === 'match' ? jeu.id : jeu, saison: s, noms: [] })
  return (
    <section className="carte" aria-label={`Saison ${s.nom}`}>
      <div className="bande__haut"><span>En cours</span><span>{etatFin(s)}</span></div>
      <h2>{s.nom}</h2>
      <p>{enumerer(s.joueurs.map(nommer(groupe, moi.id, 'Toi')))}</p>
      <p className="discret">{ailleurs ? 'Vous jouez là-bas. À la fin, le classement compte comme un match et le champion entre au palmarès.' : 'Vos parties comptent comme d’habitude. À la fin, le champion entre au palmarès, sans points en plus.'}</p>
      {!groupe.archive_le && <Btn variante={ailleurs ? 'primaire' : 'secondaire'} onClick={() => finir(ailleurs ? 'match' : 'anneePassee')}>Noter le classement final</Btn>}
      <div className="rangee">
        {ailleurs && !groupe.archive_le && <Btn className="plein" onClick={() => finir('anneePassee')}>Seulement le champion</Btn>}
        {regler && <Btn className="plein" onClick={() => allerA('lancerSaison', { jeu, saison: s })}>Modifier la saison</Btn>}
      </div>
    </section>
  )
}
