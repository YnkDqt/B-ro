import { useEffect, useState } from 'react'
import { ChoixPseudo } from './compte/ChoixPseudo.jsx'
import { Connexion } from './compte/Connexion.jsx'
import { Profil } from './compte/Profil.jsx'
import { useSession } from './noyau/auth.js'
import { lireMonProfil } from './noyau/base.js'
import { configurationOk } from './noyau/supabase.js'
import { Coquille } from './pages/Coquille.jsx'
import { EcranVide } from './pages/EcransVides.jsx'
import { PAGE_DEPART } from './pages/navigation.js'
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

export default function App({ themeDepart }) {
  if (!configurationOk) {
    return <Accueil><Empty titre="Configuration manquante" texte="VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY ne sont pas définies." /></Accueil>
  }
  return <AppConnectee themeDepart={themeDepart} />
}

function AppConnectee({ themeDepart }) {
  const session = useSession()
  const [theme, setTheme] = useState(themeDepart)
  const [page, setPage] = useState(PAGE_DEPART)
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

  return (
    <Coquille page={page} allerA={setPage} profil={profil}>
      {page === 'profil' ? (
        <Profil session={session} profil={profil} onProfil={setProfil} theme={theme} onTheme={setTheme} />
      ) : (
        <EcranVide page={page} />
      )}
    </Coquille>
  )
}
