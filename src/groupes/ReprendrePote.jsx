import { useState } from 'react'
import { apercuPote, reprendrePote } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Card, Erreur, Modal } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { contenuProfil } from './profil.js'

/** Nouveau venu : ses potes avaient peut-être déjà écrit son nom. Il le touche, voit ce qu'il contient, puis confirme. */
export function ReprendrePote({ app }) {
  const [choisi, setChoisi] = useState(null) // { id, nom, parties, records, derniere }
  const voir = useAction((apercu) => setChoisi(apercu))
  const prendre = useAction(() => { setChoisi(null); app.recharger() })
  const ouvrir = (id) => { if (!voir.occupe) voir.agir(apercuPote(id).then((r) => ({ ...r, data: r.data && { ...r.data, id } }))) }
  return (
    <Card titre="Tu es déjà dans la liste ?">
      <p className="discret">Tes potes ont peut-être noté des matchs pour toi. Touche ton nom pour voir. Sinon, joue : cette question disparaît.</p>
      <Puces joueurs={app.groupe.joueurs.filter((j) => j.actif && j.invite)} libelle="Joueurs sans compte" onChoix={ouvrir} />
      <Erreur>{voir.erreur}</Erreur>
      {choisi && (
        <Modal ouvert titre={`C’est toi, ${choisi.nom} ?`} onFermer={() => setChoisi(null)}
          actions={(
            <>
              <Btn onClick={() => setChoisi(null)}>Non, pas moi</Btn>
              <Btn variante="primaire" disabled={prendre.occupe} onClick={() => prendre.agir(reprendrePote(choisi.id))}>Oui, c’est moi</Btn>
            </>
          )}>
          <p className="fort">{contenuProfil(choisi)}</p>
          <p>Tout ce que tes potes ont noté au nom de {choisi.nom} sera à toi.</p>
          <p className="discret">Une seule fois : tu ne pourras pas prendre un autre nom ensuite. En cas d’erreur, seule la personne qui a créé le groupe peut corriger.</p>
          <Erreur>{prendre.erreur}</Erreur>
        </Modal>
      )}
    </Card>
  )
}
