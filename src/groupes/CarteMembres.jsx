import { useState } from 'react'
import { retirerMembre } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, ConfirmDialog } from '../ui/atomes.jsx'

export function CarteMembres({ groupe, userId, onChange }) {
  const [aRetirer, setARetirer] = useState(null)
  const [erreur, setErreur] = useState(null)
  const nomDe = (uid) => groupe.joueurs.find((j) => j.user_id === uid)?.nom ?? 'Joueur'
  const actifs = groupe.membres.filter((m) => m.statut === 'actif')
    .sort((a, b) => (a.role === 'proprietaire' ? -1 : b.role === 'proprietaire' ? 1 : nomDe(a.user_id).localeCompare(nomDe(b.user_id), 'fr')))
  const proprio = groupe.role === 'proprietaire'

  async function retirer() {
    const { erreur: err } = await retirerMembre(groupe.id, aRetirer)
    setARetirer(null)
    setErreur(messageErreur(err))
    if (!err) onChange()
  }

  return (
    <Card titre={`Membres (${actifs.length})`}>
      <div className="liste-lignes">
        {actifs.map((m) => (
          <div key={m.user_id} className="ligne">
            <span className="ligne__libelle">
              <b>{nomDe(m.user_id)}</b>{m.user_id === userId && <span className="discret"> (toi)</span>}
            </span>
            {m.role === 'proprietaire' && <span className="discret">Propriétaire</span>}
            {proprio && m.user_id !== userId && <Btn variante="danger" onClick={() => setARetirer(m.user_id)}>Retirer</Btn>}
          </div>
        ))}
      </div>
      {erreur && <p className="ko">{erreur}</p>}
      <ConfirmDialog ouvert={Boolean(aRetirer)} titre={`Retirer ${aRetirer ? nomDe(aRetirer) : ''} ?`} danger libelleConfirmer="Retirer"
        texte="Cette personne ne verra plus rien du groupe. Ses résultats restent dans l’historique."
        onConfirmer={retirer} onAnnuler={() => setARetirer(null)} />
    </Card>
  )
}
