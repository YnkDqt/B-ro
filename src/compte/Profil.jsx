import { deconnecter } from '../noyau/auth.js'
import { choisirTheme } from '../noyau/theme.js'
import { Btn, Card, PageTitle } from '../ui/atomes.jsx'
import { ChangerMotDePasse } from './ChangerMotDePasse.jsx'
import { ChoixPseudo } from './ChoixPseudo.jsx'
import { ControleBase } from './ControleBase.jsx'
import { EssaiNotifications } from './EssaiNotifications.jsx'
import { ExportDonnees } from './ExportDonnees.jsx'
import { SupprimerCompte } from './SupprimerCompte.jsx'

export function Profil({ session, profil, onProfil, theme, onTheme }) {
  function basculerTheme() {
    const suivant = theme === 'sombre' ? 'clair' : 'sombre'
    choisirTheme(suivant)
    onTheme(suivant)
  }

  return (
    <div className="pile">
      <PageTitle>Profil</PageTitle>
      <Card titre="Toi">
        <p className="discret">{session.user.email}</p>
        {profil ? (
          <ChoixPseudo key={profil.pseudo} userId={profil.id} pseudoActuel={profil.pseudo ?? ''} onEnregistre={onProfil} />
        ) : (
          <p className="ko">Profil introuvable : exécute les fichiers SQL signalés ci-dessous.</p>
        )}
      </Card>
      <ChangerMotDePasse />
      <Card titre="Affichage">
        <Btn onClick={basculerTheme}>{theme === 'sombre' ? 'Passer en thème clair' : 'Passer en thème sombre'}</Btn>
      </Card>
      <ControleBase />
      <EssaiNotifications />
      <ExportDonnees />
      <Btn variante="danger" plein onClick={deconnecter}>Se déconnecter</Btn>
      <SupprimerCompte userId={session.user.id} />
    </div>
  )
}
