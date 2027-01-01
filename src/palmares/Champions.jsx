import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { styleJoueur } from '../ui/couleurs.js'
import { champions } from './calcul.js'

/** Qui a le plus de titres, puis année par année. lignes : [{ id, nom, gagnants, texte, action, onOuvrir }], la plus récente d'abord. */
export function Champions({ lignes, app }) {
  const { groupe, moi } = app
  const nom = nommer(groupe, moi.id, 'Toi')
  const trait = (id) => <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, id))} />
  return (
    <section className="pile">
      <h2>Les champions</h2>
      <div>
        {champions(lignes).map((c) => (
          <div key={c.joueur} className="ligne ligne--haute">
            {trait(c.joueur)}
            <span className="ligne__libelle"><b>{nom(c.joueur)}</b><small className="discret">{enumerer(c.annees)}</small></span>
            <span className="fort">{c.annees.length} titre{c.annees.length > 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>
      <h2>Année par année</h2>
      <div>
        {lignes.map((l) => {
          const Balise = l.onOuvrir ? 'button' : 'div'
          return (
            <Balise key={l.id} className="ligne ligne--haute" {...(l.onOuvrir && { type: 'button', onClick: l.onOuvrir })}>
              {trait(l.gagnants[0])}
              <span className="ligne__libelle"><b>{l.nom} : {l.gagnants.length ? enumerer(l.gagnants.map(nom)) : 'personne'}</b>{l.texte && <small className="discret">{l.texte}</small>}</span>
              {l.onOuvrir && <span className="lien">{l.action}</span>}
            </Balise>
          )
        })}
      </div>
    </section>
  )
}
