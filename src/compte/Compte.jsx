import { deconnecter } from '../noyau/auth.js'
import { Btn, PageTitle } from '../ui/atomes.jsx'
import { ChangerMotDePasse } from './ChangerMotDePasse.jsx'
import { ControleBase } from './ControleBase.jsx'
import { ExportDonnees } from './ExportDonnees.jsx'
import { SupprimerCompte } from './SupprimerCompte.jsx'

export function Compte({ session }) {
  return (
    <div className="page">
      <PageTitle>Ton compte</PageTitle>
      <p className="discret">{session.user.email}</p>
      <ControleBase />
      <Btn onClick={deconnecter}>Se déconnecter</Btn>
      <ChangerMotDePasse />
      <ExportDonnees />
      <SupprimerCompte userId={session.user.id} />
    </div>
  )
}
