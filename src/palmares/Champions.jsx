import { useState } from 'react'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { Btn } from '../ui/atomes.jsx'
import { fondCamp, styleJoueur } from '../ui/couleurs.js'
import { champions } from './calcul.js'

// Le détail s'ouvre parfois sous la barre du bas : on fait défiler juste ce qu'il faut.
const montrer = (element) => element?.scrollIntoView({ block: 'nearest' })
const viser = (element) => element?.scrollIntoView({ block: 'start' })

/**
 * Qui a le plus de titres, puis la frise : une case par année, à la couleur du champion.
 * lignes : [{ id, nom, gagnants, texte, carte, onCorriger, onOuvrir }], la plus récente d'abord. Avec onOuvrir, la case ouvre sa page ;
 * sinon elle déplie le texte, « Partager en image » et « Corriger ». onAjouter : met la case « + Année passée » en tête. vise : la page s'ouvre ici.
 */
export function Champions({ lignes, app, onAjouter, vise = false }) {
  const { groupe, moi } = app
  const [ouverte, setOuverte] = useState(null)
  const nom = nommer(groupe, moi.id, 'Toi')
  const titres = champions(lignes)
  return (
    <section ref={vise ? viser : null} className="pile champions">
      {titres.length > 0 && <h2>Les champions</h2>}
      {titres.length > 0 && (
        <div>
          {titres.map((c) => (
            <div key={c.joueur} className="ligne">
              <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, c.joueur))} />
              <b className="ligne__libelle">{nom(c.joueur)}</b>
              <span className="fort">{c.annees.length} titre{c.annees.length > 1 ? 's' : ''}</span>
            </div>
          ))}
        </div>
      )}
      <h2>Année par année</h2>
      <div className="frise">
        {onAjouter && <button type="button" className="frise__annee frise__annee--plus" onClick={onAjouter}><b className="gros" aria-hidden="true">+</b><span>Année passée</span></button>}
        {lignes.flatMap((l) => {
          const deplie = ouverte === l.id
          const noms = l.gagnants.length ? enumerer(l.gagnants.map(nom)) : 'Personne'
          return [
            <button key={l.id} type="button" className="frise__annee" style={{ background: fondCamp(l.gagnants.map((id) => joueurDe(groupe, id))) }}
              aria-expanded={l.onOuvrir ? undefined : deplie} onClick={l.onOuvrir ?? (() => setOuverte(deplie ? null : l.id))}>
              <b className="gros">{l.nom}</b><span>{noms}</span>
            </button>,
            !l.onOuvrir && deplie && (
              <div key={`${l.id}-detail`} ref={montrer} className="frise__detail">
                <p><b>{l.nom} : {noms}</b>{l.texte && <small className="discret">{l.texte}</small>}</p>
                {l.gagnants.length > 0 && <BoutonPartager carte={l.carte} />}
                {l.onCorriger && <Btn onClick={l.onCorriger}>Corriger</Btn>}
              </div>
            ),
          ]
        })}
      </div>
    </section>
  )
}
