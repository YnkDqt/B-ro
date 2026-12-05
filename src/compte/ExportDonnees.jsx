import { useState } from 'react'
import { exporterMesDonnees } from '../noyau/base.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card } from '../ui/atomes.jsx'

/** Droit d'accès : télécharge un fichier JSON de tout ce que la personne peut lire (photos exclues). */
export function ExportDonnees() {
  const [message, setMessage] = useState(null)
  const [occupe, setOccupe] = useState(false)

  async function exporter() {
    setOccupe(true)
    const { donnees, erreur } = await exporterMesDonnees()
    setOccupe(false)
    if (erreur) return setMessage(messageErreur(erreur))
    const url = URL.createObjectURL(new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' }))
    const lien = document.createElement('a')
    lien.href = url
    lien.download = `bro-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`
    lien.click()
    URL.revokeObjectURL(url)
    setMessage('Fichier téléchargé. Garde-le hors de tout dépôt partagé.')
  }

  return (
    <Card titre="Mes données">
      <p className="discret">Un fichier JSON avec ton profil et l’historique de tes groupes. Les photos de preuve n’y sont pas.</p>
      <Btn disabled={occupe} onClick={exporter}>{occupe ? 'Préparation…' : 'Exporter mes données'}</Btn>
      {message && <p className="discret" role="status">{message}</p>}
    </Card>
  )
}
