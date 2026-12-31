import { Btn } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { CarteAnnuel } from './CarteAnnuel.jsx'
import { MesAnnuels } from './MesAnnuels.jsx'
import { anneeActive, dansGroupe, miens } from './regles.js'

const NB = 2

/** Sur l'accueil : mes objectifs pas encore tenus, et le dernier de quelques potes. */
export function ApercuAnnee({ app }) {
  const { groupe, userId, donnees, allerA } = app
  const annee = anneeActive(donnees.annuels)
  const aMoi = miens(donnees.annuels, userId, annee)
  const autres = dansGroupe(donnees.annuels, groupe.id, annee).filter((o) => o.user_id !== userId)
    .map((o) => ({ ...o, joueur: groupe.joueurs.find((j) => j.user_id === o.user_id) })).filter((o) => o.joueur)
  const enCours = aMoi.filter((o) => !o.atteint_le)
  const unParPote = autres.filter((o, i) => autres.findLastIndex((x) => x.user_id === o.user_id) === i).slice(-NB)
  const vide = aMoi.length + autres.length === 0
  if (vide && groupe.archive_le) return null
  return (
    <>
      <h2>Objectifs {annee}</h2>
      {vide && <p className="discret">À quoi tu t’engages devant la bande ?</p>}
      <MesAnnuels app={app} liste={enCours.slice(0, NB)} />
      {aMoi.length > 0 && enCours.length === 0 && <p className="discret">Tous les tiens sont tenus. Respect.</p>}
      {unParPote.map((o) => (
        <div key={o.id} className="pile" style={styleJoueur(o.joueur)}>
          <span className="discret">{o.joueur.nom}</span>
          <CarteAnnuel objectif={o} />
        </div>
      ))}
      <Btn onClick={() => allerA(vide ? 'fixer' : 'annee', { annee })}>{vide ? 'Fixer un objectif' : `Tous les objectifs ${annee}`}</Btn>
    </>
  )
}
