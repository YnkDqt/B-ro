import { Btn } from '../ui/atomes.jsx'
import { Icone } from '../ui/icones.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { ENTREES, ENTREES_RAIL, avecCadre } from './navigation.js'

function Logo({ onClick }) {
  return <button type="button" className="logo" aria-label="B/ro, accueil" onClick={onClick}>B<span>/</span>ro</button>
}

function Pastille({ nb }) {
  return nb ? <span className="pastille-nav">{nb}<span className="masque"> en attente</span></span> : null
}

/** Le groupe où l'on est, toujours visible. Ouvre la bande. */
function Groupe({ groupe, courant, onClick }) {
  if (!groupe) return null
  const nb = groupe.joueurs.filter((j) => j.actif).length
  return (
    <button type="button" className="groupe" aria-current={courant} aria-label={`Groupe ${groupe.nom}, voir la bande`} onClick={onClick}>
      <b>{groupe.nom}</b><span className="discret">{groupe.archive_le ? 'Archivé' : nb > 1 ? `La bande, ${nb} potes` : 'Ajoute tes potes'}</span>
    </button>
  )
}

/** Cadre commun : barre du bas (téléphone, sauf pendant une saisie) ou rail latéral (à partir de 768 px). */
export function Coquille({ page, allerA, moi, groupe, nbActions, children }) {
  const courant = (id) => (page === id ? 'page' : undefined)
  const cadre = avecCadre(page)
  const leGroupe = <Groupe groupe={groupe} courant={courant('bande')} onClick={() => allerA('bande')} />
  return (
    <div className={`coquille${cadre ? ' coquille--cadre' : ''}`}>
      <nav className="rail" aria-label="Navigation principale">
        <Logo onClick={() => allerA('accueil')} />
        {leGroupe}
        <Btn variante="primaire" aria-current={courant('ajouter')} onClick={() => allerA('ajouter')}>Ajouter</Btn>
        {ENTREES_RAIL.map((e) => (
          <button key={e.id} type="button" className="rail__lien" aria-current={courant(e.id)} onClick={() => allerA(e.id)}>
            {e.libelle}{e.id === 'accueil' && <Pastille nb={nbActions} />}
          </button>
        ))}
        <button type="button" className="rail__lien rail__bas" aria-current={courant('moi')} onClick={() => allerA('moi')}>
          <Jeton joueur={moi} />{moi?.nom ?? 'Profil'}
        </button>
      </nav>

      <div className="coquille__contenu">
        {cadre && (
          <header className="entete">
            <Logo onClick={() => allerA('accueil')} />
            {leGroupe}
            <div className="entete__actions">
              <button type="button" className="entete__reglages" aria-label="Réglages" onClick={() => allerA('reglages')}><Icone nom="reglages" taille={26} /></button>
              <button type="button" className="entete__profil" aria-label="Ton espace" onClick={() => allerA('moi')}><Jeton joueur={moi} /></button>
            </div>
          </header>
        )}
        {!cadre && groupe && !['partie', 'bravo'].includes(page) && <p className="rappel-groupe">{groupe.nom}</p>}
        <main>{children}</main>
      </div>

      {cadre && (
        <nav className="barre" aria-label="Navigation principale">
          {ENTREES.map((e) => (e.id === 'ajouter' ? (
            <button key={e.id} type="button" className="onglet" aria-label={e.libelle} onClick={() => allerA(e.id)}>
              <span className="onglet__plus"><Icone nom="plus" taille={30} trait={3} /></span>
            </button>
          ) : (
            <button key={e.id} type="button" className="onglet" aria-current={courant(e.id)} onClick={() => allerA(e.id)}>
              <span className="onglet__icone"><Icone nom={e.id} />{e.id === 'accueil' && <Pastille nb={nbActions} />}</span>
              {e.libelle}
            </button>
          )))}
        </nav>
      )}
    </div>
  )
}
