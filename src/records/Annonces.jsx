import { joueurDe, nommer } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { retirerAnnonce } from '../noyau/base-ambiance.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { phraseAnnonce, resteJours } from './annonces.js'

/** Qui vise quel record, et combien de temps il lui reste. surFiche : déjà sur la fiche du record, où l'on peut renoncer. */
export function Annonces({ liste, app, surFiche = false }) {
  const { groupe, moi, allerA, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  const nom = nommer(groupe, moi.id)
  return (
    <div className="pile">
      {liste.map((a) => {
        const { titre, texte } = phraseAnnonce(a, { record: groupe.disciplines.find((d) => d.id === a.discipline_id), nom, moiId: moi.id })
        const Balise = surFiche ? 'div' : 'button'
        return (
          <div key={a.id} className="nouvelle">
            <LienJoueur joueur={joueurDe(groupe, a.joueur_id)} app={app} />
            <Balise className="nouvelle__texte" {...(surFiche ? {} : { type: 'button', onClick: () => allerA('fiche', { id: a.discipline_id }) })}>
              <b className="fort">{titre}, {resteJours(a.limite)}</b>{!surFiche && <span className="discret">{texte}</span>}
            </Balise>
            {surFiche && a.joueur_id === moi.id && !groupe.archive_le && <Btn disabled={occupe} onClick={() => agir(retirerAnnonce(a.id))}>Renoncer</Btn>}
          </div>
        )
      })}
      <Erreur>{erreur}</Erreur>
    </div>
  )
}
