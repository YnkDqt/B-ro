import { useEffect, useState } from 'react'
import { ChoixPseudo } from './compte/ChoixPseudo.jsx'
import { Connexion } from './compte/Connexion.jsx'
import { Profil } from './compte/Profil.jsx'
import { lireCodeInvitation } from './groupes/invitation.js'
import { PageGroupe } from './groupes/PageGroupe.jsx'
import { RejoindreParLien } from './groupes/RejoindreParLien.jsx'
import { SansGroupe } from './groupes/SansGroupe.jsx'
import { useGroupes } from './groupes/useGroupes.js'
import { useSession } from './noyau/auth.js'
import { lireMonProfil } from './noyau/base.js'
import { configurationOk } from './noyau/supabase.js'
import { Coquille } from './pages/Coquille.jsx'
import { PageAjouter } from './resultats/PageAjouter.jsx'
import { PageFil } from './resultats/PageFil.jsx'
import { useResultats } from './resultats/useResultats.js'
import { PageClassements } from './classements/PageClassements.jsx'
import { PageRecords } from './records/PageRecords.jsx'
import { PageParis } from './paris/PageParis.jsx'
import { PAGE_DEPART } from './pages/navigation.js'
import { useActions } from './pages/useActions.js'
import { Empty } from './ui/atomes.jsx'

function Accueil({ children }) {
  return (
    <div className="accueil">
      <div className="accueil__boite">
        <span className="logo">B<span>/</span>ro</span>
        {children}
      </div>
    </div>
  )
}

// Code d'invitation lu une seule fois au chargement, puis retiré de l'adresse.
const CODE_INVITATION = lireCodeInvitation(window.location.search)
if (CODE_INVITATION) window.history.replaceState(null, '', window.location.pathname)

export default function App({ themeDepart }) {
  if (!configurationOk) {
    return <Accueil><Empty titre="Configuration manquante" texte="VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY ne sont pas définies." /></Accueil>
  }
  return <AppConnectee themeDepart={themeDepart} />
}

function AppConnectee({ themeDepart }) {
  const session = useSession()
  // undefined = chargement ; null = profil absent (SQL non exécuté).
  const [profil, setProfil] = useState(undefined)
  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return
    let actif = true
    lireMonProfil(userId).then(({ profil: p }) => { if (actif) setProfil(p ?? null) })
    return () => { actif = false; setProfil(undefined) }
  }, [userId])

  if (session === undefined) return <Accueil><p className="discret">Chargement…</p></Accueil>
  if (!session) return <Connexion />
  if (profil === undefined) return <Accueil><p className="discret">Chargement…</p></Accueil>

  if (profil && !profil.pseudo) {
    return (
      <Accueil>
        <h1>Bienvenue</h1>
        <p className="discret">Choisis le pseudo que verra ton groupe.</p>
        <ChoixPseudo userId={profil.id} onEnregistre={setProfil} libelleBouton="Continuer" />
      </Accueil>
    )
  }

  return <Application session={session} profil={profil} setProfil={setProfil} themeDepart={themeDepart} />
}

function Application({ session, profil, setProfil, themeDepart }) {
  const userId = session.user.id
  const [theme, setTheme] = useState(themeDepart)
  const [page, setPage] = useState(PAGE_DEPART)
  const [invitation, setInvitation] = useState(CODE_INVITATION)
  const { groupes, groupe, recharger } = useGroupes(userId, profil?.groupe_courant)
  const pastilles = useActions(groupe?.id, page)
  const majProfil = (champs) => setProfil((p) => ({ ...p, ...champs }))

  function contenu() {
    if (page === 'profil') return <Profil session={session} profil={profil} onProfil={setProfil} theme={theme} onTheme={setTheme} />
    if (groupe === undefined) return <p className="discret">Chargement…</p>
    if (groupe === null) return <SansGroupe onChange={async () => { const { profil: p } = await lireMonProfil(userId); setProfil(p); recharger() }} />
    if (page === 'groupe') return <PageGroupe key={groupe.id} groupe={groupe} groupes={groupes} userId={userId} onChange={recharger} onProfil={majProfil} />
    return <EspaceGroupe key={groupe.id} page={page} groupe={groupe} userId={userId} allerA={setPage} />
  }

  return (
    <Coquille page={page} allerA={setPage} profil={profil} nomGroupe={groupe?.nom} pastilles={pastilles}>
      {contenu()}
      {invitation && profil && (
        <RejoindreParLien code={invitation} onFini={(id) => {
          setInvitation(null)
          if (id) { majProfil({ groupe_courant: id }); recharger(); setPage('fil') }
        }} />
      )}
    </Coquille>
  )
}

/** Pages qui vivent des résultats du groupe courant. */
function EspaceGroupe({ page, groupe, userId, allerA }) {
  const donnees = useResultats(groupe.id)
  if (page === 'fil') return <PageFil groupe={groupe} userId={userId} donnees={donnees} allerA={allerA} />
  if (page === 'ajouter') return <PageAjouter groupe={groupe} userId={userId} donnees={donnees} allerA={allerA} />
  if (page === 'classements') return <PageClassements groupe={groupe} donnees={donnees} />
  if (page === 'records') return <PageRecords groupe={groupe} donnees={donnees} allerA={allerA} />
  return <PageParis groupe={groupe} userId={userId} allerA={allerA} />
}
