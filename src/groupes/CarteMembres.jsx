import { useState } from 'react'
import { retirerMembre } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Card, ConfirmDialog, Erreur } from '../ui/atomes.jsx'

/** Les personnes inscrites. La personne qui a créé le groupe peut en retirer. */
export function CarteMembres({ groupe, userId, onChange }) {
  const [aRetirer, setARetirer] = useState(null)
  const { agir, erreur } = useAction(onChange)
  const nomDe = (uid) => groupe.joueurs.find((j) => j.user_id === uid)?.nom ?? 'Joueur'
  const actifs = groupe.membres.filter((m) => m.statut === 'actif')
    .sort((a, b) => Number(b.role === 'proprietaire') - Number(a.role === 'proprietaire') || nomDe(a.user_id).localeCompare(nomDe(b.user_id), 'fr'))
  const proprio = groupe.role === 'proprietaire'

  return (
    <Card titre="Les inscrits">
      {actifs.map((m) => (
        <div key={m.user_id} className="ligne">
          <span className="ligne__libelle"><b>{nomDe(m.user_id)}</b> <span className="discret">{[m.user_id === userId && 'toi', m.role === 'proprietaire' && 'a créé le groupe'].filter(Boolean).join(', ')}</span></span>
          {proprio && m.user_id !== userId && <Btn variante="danger" onClick={() => setARetirer(m.user_id)}>Retirer</Btn>}
        </div>
      ))}
      <Erreur>{erreur}</Erreur>
      <ConfirmDialog ouvert={Boolean(aRetirer)} titre={`Retirer ${aRetirer ? nomDe(aRetirer) : ''} ?`} libelleConfirmer="Retirer"
        texte="Cette personne ne verra plus rien du groupe. Ses matchs restent dans l’historique."
        onConfirmer={() => { setARetirer(null); agir(retirerMembre(groupe.id, aRetirer)) }} onAnnuler={() => setARetirer(null)} />
    </Card>
  )
}
