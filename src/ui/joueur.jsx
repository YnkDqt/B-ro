// Affichage des joueurs : une couleur chacun, découpée comme la barre du logo.
import { styleJoueur } from './couleurs.js'

/** Initiale sur la couleur du joueur. */
export function Jeton({ joueur, grand = false }) {
  return <span className={`jeton${grand ? ' jeton--grand' : ''}`} style={styleJoueur(joueur)} aria-hidden="true">{(joueur?.nom?.trim()[0] ?? '?').toUpperCase()}</span>
}

/**
 * Noms à toucher. choisis : identifiants sélectionnés ; pris : identifiants grisés (déjà dans l'autre camp) ; numeros : affiche l'ordre de choix.
 */
export function Puces({ joueurs, choisis = [], pris = [], numeros = false, libelle, onChoix }) {
  return (
    <div className="puces" role="group" aria-label={libelle}>
      {joueurs.map((j) => (
        <button key={j.id} type="button" className="puce" style={styleJoueur(j)} aria-pressed={choisis.includes(j.id)}
          data-numero={numeros && choisis.includes(j.id) ? choisis.indexOf(j.id) + 1 : undefined}
          disabled={pris.includes(j.id)} onClick={() => onChoix(j.id)}>{j.nom}</button>
      ))}
    </div>
  )
}

/** Face-à-face de deux joueurs, avec le nombre de victoires de chacun. onClick facultatif. */
export function Duel({ a, b, nomA = a?.nom, nomB = b?.nom, scoreA, scoreB, onClick, libelle }) {
  const x = 50 + Math.max(-14, Math.min(14, (scoreA - scoreB) * 3))
  const Balise = onClick ? 'button' : 'div'
  return (
    <Balise className={`duel${Math.max(scoreA, scoreB) > 9 ? ' duel--long' : ''}`} style={{ '--x': `${x}%` }}
      {...(onClick ? { type: 'button', onClick, 'aria-label': libelle } : {})}>
      <span className="duel__a" style={styleJoueur(a)} />
      <span className="duel__b" style={styleJoueur(b)} />
      <b>{nomA}</b><b>{nomB}</b>
      <span className="gros">{scoreA}</span><span className="gros">{scoreB}</span>
    </Balise>
  )
}
