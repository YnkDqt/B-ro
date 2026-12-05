import { useState } from 'react'
import { honorerGage } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card } from '../ui/atomes.jsx'
import { peutHonorer } from './regles.js'

/** Gages encore dus. Un autre membre que le débiteur les marque comme faits. */
export function CarteGages({ gages, groupe, monJoueurId, onChange }) {
  const [erreur, setErreur] = useState(null)
  const nom = (id) => (id === monJoueurId ? 'Toi' : groupe.joueurs.find((j) => j.id === id)?.nom ?? '?')

  async function fait(g) {
    const { erreur: err } = await honorerGage(g.source, g.source_id, g.joueur_id)
    setErreur(messageErreur(err))
    if (!err) onChange()
  }

  return (
    <Card titre="Gages à honorer" className="carte--or">
      <div className="liste-lignes">
        {gages.map((g) => (
          <div key={`${g.source}-${g.source_id}-${g.joueur_id}`} className="ligne">
            <span className="ligne__libelle">
              <b>{nom(g.joueur_id)}</b> : {g.gage}
              {g.sujet && <span className="option-pari__noms"><br />{g.source === 'pari' ? 'Pari' : 'Défi'} « {g.sujet} »</span>}
            </span>
            {peutHonorer(g, monJoueurId) && <Btn onClick={() => fait(g)}>Fait</Btn>}
          </div>
        ))}
      </div>
      {erreur && <p className="ko" role="alert">{erreur}</p>}
    </Card>
  )
}
