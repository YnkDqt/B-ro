import { joueurDe, nommer } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { honorerGage } from '../noyau/base-paris.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Card, Erreur } from '../ui/atomes.jsx'
import { peutHonorer } from './regles.js'

/** Gages encore dus. Un autre joueur que le débiteur les marque comme faits. */
export function CarteGages({ gages, app }) {
  const { groupe, moi, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  return (
    <Card titre="Gages à faire">
      {gages.map((g) => (
        <div key={`${g.source}-${g.source_id}-${g.joueur_id}`} className="ligne">
          <LienJoueur joueur={joueurDe(groupe, g.joueur_id)} app={app} />
          <span className="ligne__libelle"><b>{nommer(groupe, moi.id, 'Toi')(g.joueur_id)}</b> : {g.gage}{g.sujet && <><br /><span className="discret petit">{g.sujet}</span></>}</span>
          {peutHonorer(g, moi.id) && <Btn disabled={occupe} onClick={() => agir(honorerGage(g.source, g.source_id, g.joueur_id))}>C’est fait</Btn>}
        </div>
      ))}
      <Erreur>{erreur}</Erreur>
    </Card>
  )
}
