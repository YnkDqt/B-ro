import { useState } from 'react'
import { Btn, Modal } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { CarteAnnuel } from './CarteAnnuel.jsx'
import { CourbeAnnuel } from './CourbeAnnuel.jsx'
import { DetailAnnuel } from './DetailAnnuel.jsx'
import { Mots } from './Mots.jsx'

/** Les objectifs d'une personne. Les miens s'ouvrent pour avancer, partager ou abandonner ; ceux d'un pote, pour les suivre et lui laisser un mot. */
export function Annuels({ app, liste, joueur = app.moi }) {
  const [ouvert, setOuvert] = useState(null)
  const objectif = liste.find((o) => o.id === ouvert)
  const fermer = () => setOuvert(null)
  if (liste.length === 0) return null
  return (
    <div className="pile" style={styleJoueur(joueur)}>
      {liste.map((o) => <CarteAnnuel key={o.id} objectif={o} nbMots={app.donnees.mots.filter((m) => m.objectif_id === o.id).length} onOuvrir={() => setOuvert(o.id)} />)}
      {objectif && joueur.id === app.moi.id && <DetailAnnuel objectif={objectif} app={app} onFermer={fermer} />}
      {objectif && joueur.id !== app.moi.id && (
        <Modal ouvert titre={`Objectif de ${joueur.nom}`} onFermer={fermer} actions={<Btn onClick={fermer}>Fermer</Btn>}>
          <CarteAnnuel objectif={objectif} />
          <CourbeAnnuel objectif={objectif} joueur={joueur} />
          <Mots objectif={objectif} app={app} />
        </Modal>
      )}
    </div>
  )
}
