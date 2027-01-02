import { useCallback, useEffect, useState } from 'react'
import { PageAnnee } from './annee/PageAnnee.jsx'
import { PageFixer } from './annee/PageFixer.jsx'
import { PageBilan } from './bilan/PageBilan.jsx'
import { PageClassement } from './classements/PageClassement.jsx'
import { ChoixPseudo } from './compte/ChoixPseudo.jsx'
import { Compte } from './compte/Compte.jsx'
import { Connexion } from './compte/Connexion.jsx'
import { Profil } from './compte/Profil.jsx'
import { PageDefi } from './defis/PageDefi.jsx'
import { lireCodeInvitation } from './groupes/invitation.js'
import { joueurDuCompte } from './groupes/joueurs.js'
import { PageBande } from './groupes/PageBande.jsx'
import { PageEntrainement } from './entrainement/PageEntrainement.jsx'
import { PageGroupe } from './groupes/PageGroupe.jsx'
import { PagePote } from './groupes/PagePote.jsx'
import { RejoindreParLien } from './groupes/RejoindreParLien.jsx'
import { SansGroupe } from './groupes/SansGroupe.jsx'
import { useGroupes } from './groupes/useGroupes.js'
import { useSession } from './noyau/auth.js'
import { PageJeu } from './jeux/PageJeu.jsx'
import { PageJeux } from './jeux/PageJeux.jsx'
import { PageJournal } from './journal/PageJournal.jsx'
import { PageMoi } from './moi/PageMoi.jsx'
import { choisirGroupeCourant } from './noyau/base-groupes.js'
import { lireMonProfil } from './noyau/base.js'
import { messageErreur } from './noyau/erreurs.js'
import { configurationOk } from './noyau/supabase.js'
import { PageObjectif } from './objectifs/PageObjectif.jsx'
import { PageObjectifs } from './objectifs/PageObjectifs.jsx'
import { Coquille } from './pages/Coquille.jsx'
import { PageAccueil } from './pages/PageAccueil.jsx'
import { PageAjouter } from './pages/PageAjouter.jsx'
import { PageGardee } from './pages/PageGardee.jsx'
import { PageBravo } from './pages/PageBravo.jsx'
import { PageReglages } from './reglages/PageReglages.jsx'
import { avecCadre } from './pages/navigation.js'
import { useActions } from './pages/useActions.js'
import { useDonnees } from './pages/useDonnees.js'
import { useLien } from './pages/useLien.js'
import { usePage } from './pages/usePage.js'
import { PagePari } from './paris/PagePari.jsx'
import { PageGages } from './paris/PageGages.jsx'
import { PageParis } from './paris/PageParis.jsx'
import { PageCompter } from './parties/PageCompter.jsx'
import { PagePartie } from './parties/PagePartie.jsx'
import { PagePause } from './parties/PagePause.jsx'
import { PageFiche } from './records/PageFiche.jsx'
import { PageMarque } from './records/PageMarque.jsx'
import { PageMur } from './records/PageMur.jsx'
import { PageRecord } from './records/PageRecord.jsx'
import { ReglerJeux } from './reglages/ReglerJeux.jsx'
import { ReglerRecords } from './reglages/ReglerRecords.jsx'
import { PageMatch } from './resultats/PageMatch.jsx'
import { PageAnimer } from './concours/PageAnimer.jsx'
import { PageConcours } from './concours/PageConcours.jsx'
import { PageEpreuve } from './olympiades/PageEpreuve.jsx'
import { PageOlympiade } from './olympiades/PageOlympiade.jsx'
import { PageProgramme } from './olympiades/PageProgramme.jsx'
import { PageAnneePassee } from './palmares/PageAnneePassee.jsx'
import { PageLancerSaison } from './saisons/PageLancerSaison.jsx'
import { PageLancerPronos } from './pronos/PageLancerPronos.jsx'
import { PagePalmares } from './pronos/PagePalmares.jsx'
import { PageProno } from './pronos/PageProno.jsx'
import { PagePronos } from './pronos/PagePronos.jsx'
import { PageSaisonPronos } from './pronos/PageSaisonPronos.jsx'
import { PageTableau } from './tournois/PageTableau.jsx'
import { PageTournoi } from './tournois/PageTournoi.jsx'
import { Btn, Empty } from './ui/atomes.jsx'

/** Écrans hors de l'app : connexion, premier pseudo, chargement. */
function Porte({ children }) {
  return (
    <div className="porte">
      <div className="porte__boite">
        <span className="logo">B<span>/</span>ro</span>
        {children}
      </div>
    </div>
  )
}

// Code d'invitation lu une seule fois au chargement, puis retiré de l'adresse.
const CODE_INVITATION = lireCodeInvitation(window.location.search)
if (CODE_INVITATION) window.history.replaceState(null, '', window.location.pathname)

// Pages qui vivent des données du groupe. Chacune reçoit « app » (groupe, moi, donnees, allerA…) et ses paramètres.
const PAGES_GROUPE = {
  accueil: PageAccueil, journal: PageJournal, records: PageMur, fiche: PageFiche, classement: PageClassement, bande: PageBande, pote: PagePote, moi: PageMoi, annee: PageAnnee, fixer: PageFixer,
  ajouter: PageAjouter, match: PageMatch, record: PageRecord, marque: PageMarque, defi: PageDefi, pari: PagePari,
  paris: PageParis, gages: PageGages, objectif: PageObjectif, objectifs: PageObjectifs, bravo: PageBravo, groupe: PageGroupe,
  jeux: PageJeux, jeu: PageJeu, compter: PageCompter, partie: PagePartie, pause: PagePause, tournoi: PageTournoi, tableau: PageTableau, olympiade: PageOlympiade, programme: PageProgramme, epreuve: PageEpreuve, animer: PageAnimer, concours: PageConcours,
  pronos: PagePronos, saisonPronos: PageSaisonPronos, lancerPronos: PageLancerPronos, prono: PageProno, palmares: PagePalmares, anneePassee: PageAnneePassee, lancerSaison: PageLancerSaison,
  reglages: PageReglages, reglerJeux: ReglerJeux, reglerRecords: ReglerRecords, entrainement: PageEntrainement, bilan: PageBilan,
}

export default function App({ themeDepart }) {
  if (!configurationOk) {
    return <Porte><Empty titre="Configuration manquante" texte="VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY ne sont pas définies." /></Porte>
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

  if (session === undefined) return <Porte><p className="discret">Chargement…</p></Porte>
  if (!session) return <Porte><Connexion invite={Boolean(CODE_INVITATION)} /></Porte>
  if (profil === undefined) return <Porte><p className="discret">Chargement…</p></Porte>
  if (profil && !profil.pseudo) {
    return (
      <Porte>
        <h1>Comment on t’appelle ?</h1>
        <ChoixPseudo userId={profil.id} onEnregistre={setProfil} libelleBouton="Continuer" />
      </Porte>
    )
  }
  return <Application session={session} profil={profil} setProfil={setProfil} themeDepart={themeDepart} />
}

function Application({ session, profil, setProfil, themeDepart }) {
  const userId = session.user.id
  const [theme, setTheme] = useState(themeDepart)
  const { page, params, n, allerA, retour } = usePage(userId)
  const [invitation, setInvitation] = useState(CODE_INVITATION)
  const { groupes, groupe, erreur, recharger: rechargerGroupes } = useGroupes(userId, profil?.groupe_courant)
  const { donnees, recharger: rechargerDonnees } = useDonnees(groupe?.id, groupe?.saison)
  const nbActions = useActions(groupe?.id, `${page}-${donnees.tour}`)
  const moi = groupe ? joueurDuCompte(groupe, userId) : null
  const recharger = useCallback(() => { rechargerGroupes(); rechargerDonnees() }, [rechargerGroupes, rechargerDonnees])
  const majProfil = (champs) => setProfil((p) => ({ ...p, ...champs }))

  const suite = groupes?.find((g) => g.suite_de === groupe?.id && !g.archive_le)

  /** Passe à un autre groupe, sur tous mes appareils. */
  async function changerGroupe(id) {
    const r = await choisirGroupeCourant(userId, id)
    if (!r.erreur) { majProfil({ groupe_courant: id }); recharger() }
    return r
  }
  useLien({ groupes, groupe, changerGroupe, allerA })
  const oublierGroupe = () => majProfil({ groupe_courant: null })

  function contenu() {
    // Sans groupe, « Moi » se réduit aux réglages du profil.
    if (page === 'profil' || (page === 'moi' && groupe === null)) {
      return <Profil profil={profil} onProfil={(p) => { setProfil(p); recharger() }} theme={theme} onTheme={setTheme} moi={moi} allerA={allerA} recharger={recharger} />
    }
    if (page === 'compte') return <Compte session={session} />
    const erreurChargement = erreur ?? donnees.erreur
    if (erreurChargement) {
      return (
        <div className="page">
          <Empty titre="Ça ne charge pas." texte={`${messageErreur(erreurChargement)} Si ça continue, regarde « Ton compte » dans ton profil.`}
            action={<button type="button" className="btn btn--primaire" onClick={recharger}>Réessayer</button>} />
        </div>
      )
    }
    if (groupe === null) return <SansGroupe onChange={(id) => { majProfil({ groupe_courant: id }); recharger() }} />
    if (!groupe || !moi || !donnees.pret) return <div className="page"><p className="discret">Chargement…</p></div>
    // Rien de nouveau dans un groupe archivé ; seule la page de réussite, déjà passée, reste lisible.
    if (groupe.archive_le && !avecCadre(page) && page !== 'bravo') {
      return <div className="page"><Empty titre="Ce groupe est archivé." texte="Tu peux tout relire, mais plus rien noter." action={<Btn variante="primaire" onClick={() => allerA('groupe')}>Voir mes groupes</Btn>} /></div>
    }
    const Page = PAGES_GROUPE[page]
    const app = { groupe, groupes, userId, moi, donnees, allerA, retour, recharger, changerGroupe, oublierGroupe }
    return <PageGardee key={`${groupe.id}-${page}-${n}-${params.ouvrir?.id ?? params.id ?? ''}`} userId={userId} groupeId={groupe.id} page={page} params={params}><Page app={app} params={params} /></PageGardee>
  }

  return (
    <Coquille page={page} allerA={allerA} moi={moi} groupe={groupe} nbActions={nbActions}>
      {groupe?.archive_le && avecCadre(page) && (
        <p className="bandeau">Groupe archivé, en lecture seule. {suite && <Btn variante="lien" onClick={() => changerGroupe(suite.id)}>Aller à {suite.nom}</Btn>}</p>
      )}
      {contenu()}
      {invitation && profil && (
        <RejoindreParLien code={invitation} onFini={(id) => {
          setInvitation(null)
          if (id) { majProfil({ groupe_courant: id }); recharger(); allerA('accueil') }
        }} />
      )}
    </Coquille>
  )
}
