import { texteDelta } from './elo.js'

/** Lignes de classement : rang, nom, petite valeur (variation), valeur principale. */
export function Tableau({ lignes, limite }) {
  return (
    <div className="liste-lignes">
      {lignes.slice(0, limite).map((l, i) => (
        <div key={l.joueur_id} className="ligne">
          <span className="classement__rang">{i + 1}</span>
          <span className={`ligne__libelle${i === 0 ? ' gras' : ''}`}>{l.nom}{!l.actif && <span className="discret"> (parti)</span>}</span>
          {l.petit !== undefined && <span className={`chiffre petit ${l.petit > 0 ? 'ok' : l.petit < 0 ? 'ko' : 'discret'}`}>{texteDelta(l.petit)}</span>}
          <span className="chiffre classement__valeur">{l.valeur}</span>
        </div>
      ))}
    </div>
  )
}
