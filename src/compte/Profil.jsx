import { ChoixCouleur } from '../groupes/ChoixCouleur.jsx'
import { choisirTheme } from '../noyau/theme.js'
import { Btn, PageTitle, Question } from '../ui/atomes.jsx'
import { ChoixPseudo } from './ChoixPseudo.jsx'
import { Notifications } from './Notifications.jsx'

/** Moi : couleur dans le groupe courant, nom, affichage, notifications. Le reste est rangé dans « Ton compte ». */
export function Profil({ profil, onProfil, theme, onTheme, moi, allerA, recharger }) {
  function basculerTheme() {
    const suivant = theme === 'sombre' ? 'clair' : 'sombre'
    choisirTheme(suivant)
    onTheme(suivant)
  }

  return (
    <div className="page">
      <PageTitle>{profil?.pseudo ?? 'Profil'}</PageTitle>
      {moi && <Question titre="Ta couleur"><ChoixCouleur joueur={moi} marque="Toi" onChange={recharger} /></Question>}
      {profil
        ? <ChoixPseudo key={profil.pseudo} userId={profil.id} pseudoActuel={profil.pseudo ?? ''} onEnregistre={onProfil} />
        : <p className="ko">Profil introuvable : ouvre « Ton compte » pour voir ce qui manque.</p>}
      <Question titre="Affichage"><Btn onClick={basculerTheme}>{theme === 'sombre' ? 'Passer en clair' : 'Passer en sombre'}</Btn></Question>
      <Notifications />
      <Btn variante="lien" onClick={() => allerA('compte')}>Ton compte : mot de passe, données, déconnexion</Btn>
    </div>
  )
}
