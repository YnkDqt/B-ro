import { joueurDe, nommer } from '../groupes/joueurs.js'
import { styleJoueur } from '../ui/couleurs.js'

/** Un classement de pronos : [{ joueur, rang, points }]. texte(l) : la petite ligne ; onChoix facultatif, choisi : la ligne ouverte. */
export function LignesPronos({ lignes, app, texte, choisi, onChoix }) {
  const nom = nommer(app.groupe, app.moi.id, 'Toi')
  const Balise = onChoix ? 'button' : 'div'
  return (
    <div>
      {lignes.map((l) => (
        <Balise key={l.joueur} className="ligne ligne--haute" {...(onChoix && { type: 'button', 'aria-pressed': choisi === l.joueur, onClick: () => onChoix(l.joueur) })}>
          <span className="trait-couleur" style={styleJoueur(joueurDe(app.groupe, l.joueur))} />
          <span className="gros pronos__rang">{l.rang}</span>
          <span className="ligne__libelle"><b className={choisi === l.joueur ? 'pronos__choisi' : undefined}>{nom(l.joueur)}</b>{texte && <small className="discret">{texte(l)}</small>}</span>
          <span className="gros">{l.points.toLocaleString('fr-FR')}</span>
        </Balise>
      ))}
    </div>
  )
}
