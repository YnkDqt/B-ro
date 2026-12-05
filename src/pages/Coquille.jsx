import { Icone } from '../ui/icones.jsx'
import { ENTREES } from './navigation.js'

function initiale(pseudo) {
  return (pseudo?.trim()[0] ?? '?').toUpperCase()
}

function Pastille({ nb }) {
  if (!nb) return null
  return <span className="pastille-nav">{nb}<span className="masque"> en attente</span></span>
}

/** Cadre commun : barre du bas (téléphone) ou rail latéral (à partir de 768 px). */
export function Coquille({ page, allerA, profil, nomGroupe, pastilles = {}, children }) {
  const courant = (id) => (page === id ? 'page' : undefined)
  return (
    <div className="coquille">
      <nav className="rail" aria-label="Navigation principale">
        <span className="logo">B<span>/</span>ro</span>
        <button type="button" className="btn btn--primaire rail__ajouter" onClick={() => allerA('ajouter')} aria-current={courant('ajouter')}>
          <Icone nom="plus" taille={18} /> Ajouter
        </button>
        {ENTREES.filter((e) => e.id !== 'ajouter').map((e) => (
          <button key={e.id} type="button" className="rail__lien" aria-current={courant(e.id)} onClick={() => allerA(e.id)}>
            <Icone nom={e.icone} /> {e.libelle}<Pastille nb={pastilles[e.id]} />
          </button>
        ))}
        <button type="button" className="rail__lien rail__bas" aria-current={courant('profil')} onClick={() => allerA('profil')}>
          <span className="avatar avatar--petit" aria-hidden="true">
            {initiale(profil?.pseudo)}
          </span>
          {profil?.pseudo ?? 'Profil'}
        </button>
      </nav>

      <div className="coquille__contenu">
        <header className="entete">
          <span className="logo entete__logo-mobile">B<span>/</span>ro</span>
          <button type="button" className="entete__groupe" aria-current={courant('groupe')} onClick={() => allerA('groupe')}>
            {nomGroupe ?? 'Aucun groupe'} <Icone nom="bas" taille={16} />
          </button>
          <button type="button" className="avatar entete__logo-mobile" aria-label="Profil" onClick={() => allerA('profil')}>
            {initiale(profil?.pseudo)}
          </button>
        </header>
        <main>{children}</main>
      </div>

      <nav className="barre" aria-label="Navigation principale">
        {ENTREES.map((e) => (
          <button key={e.id} type="button" className={`onglet${e.id === 'ajouter' ? ' onglet--plus' : ''}`}
            aria-current={courant(e.id)} aria-label={e.id === 'ajouter' ? 'Ajouter un résultat' : undefined} onClick={() => allerA(e.id)}>
            {e.id === 'ajouter' ? <span className="rond"><Icone nom="plus" taille={26} /></span> : <><span className="onglet__icone"><Icone nom={e.icone} /><Pastille nb={pastilles[e.id]} /></span>{e.libelle}</>}
          </button>
        ))}
      </nav>
    </div>
  )
}
