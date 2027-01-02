import { useState } from 'react'
import { finirPronos, supprimerPronos } from '../noyau/base-pronos.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { carteClassement } from '../partage/cartes.js'
import { Btn, Choix, ConfirmDialog, Empty, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { championSeul, pluriel, premiers, rangs } from './calcul.js'
import { LignesPronos } from './LignesPronos.jsx'
import { usePronos } from './usePronos.js'
import { VueChampionnat } from './VueChampionnat.jsx'
import { VueRemplir } from './VueRemplir.jsx'

const GENERAL = 'general'

/** Une saison de pronos : on remplit, puis on suit, puis on couronne. params.id : la saison. */
export function PageSaisonPronos({ app, params }) {
  const { groupe, moi, userId, allerA, retour, recharger } = app
  const { saison: s, erreur: erreurLecture, relire } = usePronos(params.id)
  const [vue, setVue] = useState(GENERAL)
  const [demande, setDemande] = useState(null)
  const finir = useAction(() => { recharger(); relire() })
  const effacer = useAction(() => { recharger(); retour() })
  if (erreurLecture && !s) return <div className="page"><Empty titre="Saison introuvable." texte={messageErreur(erreurLecture)} action={<Btn onClick={retour}>Retour</Btn>} /></div>
  if (!s) return <div className="page"><p className="discret">Chargement…</p></div>

  const nom = nommer(groupe, moi.id, 'Toi')
  const aMoi = !groupe.archive_le && (s.cree_par === userId || groupe.membres.some((m) => m.user_id === userId && m.role === 'proprietaire'))
  const seul = s.classement && championSeul(s.classement)
  const tete = s.fini_le ? premiers(s.classement) : []
  const autres = s.joueurs.filter((id) => !tete.includes(id))
  const championnat = s.championnats.find((c) => c.id === vue)
  const manque = s.championnats.filter((c) => !c.reel)
  const confirmer = () => { setDemande(null); if (demande === 'finir') finir.agir(finirPronos(s.id, true)); else effacer.agir(supprimerPronos(s.id)) }

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Pronos {s.nom}</PageTitle>
      {!s.ferme ? <VueRemplir saison={s} app={app} /> : (
        <>
          {s.championnats.length > 0 && <Choix libelle="Classement" options={[{ id: GENERAL, nom: 'Général' }, ...s.championnats.map((c) => ({ id: c.id, nom: c.nom }))]} valeur={vue} onChange={setVue} />}
          {championnat ? <VueChampionnat key={championnat.id} saison={s} championnat={championnat} app={app} relire={relire} /> : (
            <>
              {tete.length > 0 && (
                <div className="affiche" style={styleJoueur(joueurDe(groupe, tete[0]))}>
                  <span>Champion des pronos {s.nom}</span>
                  <h1>{enumerer(tete.map(nom))}</h1>
                </div>
              )}
              {tete.length > 0 && <BoutonPartager carte={carteClassement({
                sur: 'Pronos foot', titre: `Champion ${s.nom}`, groupe,
                places: seul ? tete.map((id) => ({ joueurs: [id], rang: 1 })) : rangs(s.classement).map((l) => ({ joueurs: [l.joueur], rang: l.rang, texte: `${pluriel(l.titres, 'championnat')}, ${pluriel(l.points, 'point')}` })),
              })} />}
              {seul ? <p>{autres.length > 0 && `${enumerer(autres.map(nommer(groupe, moi.id, 'toi')))} jou${autres.length > 1 ? 'aient' : 'ait'} aussi. `}On ne connaît que le champion.</p> : <LignesPronos lignes={rangs(s.classement)} app={app} texte={(l) => (l.titres ? `${pluriel(l.titres, 'championnat')} gagné${l.titres > 1 ? 's' : ''}` : 'Aucun championnat gagné')} />}
              <p className="discret">Gagne qui remporte le plus de championnats, puis le plus de points.{!s.fini_le && manque.length > 0 && ` Il manque le vrai classement : ${enumerer(manque.map((c) => c.nom))}.`}</p>
              {aMoi && s.limite && !s.fini_le && <Btn variante="primaire" disabled={finir.occupe || manque.length > 0} onClick={() => setDemande('finir')}>C’est fini, place au champion</Btn>}
              {aMoi && s.limite && s.fini_le && <Btn disabled={finir.occupe} onClick={() => finir.agir(finirPronos(s.id, false))}>Rouvrir pour corriger</Btn>}
              {aMoi && !s.limite && <Btn onClick={() => allerA('palmares', { saison: s })}>Corriger</Btn>}
            </>
          )}
        </>
      )}
      {aMoi && !s.ferme && <Btn onClick={() => allerA('lancerPronos', { saison: s })}>Changer la date, les joueurs ou les équipes</Btn>}
      <Erreur>{finir.erreur ?? effacer.erreur}</Erreur>
      {aMoi && !championnat && <Btn variante="danger" disabled={effacer.occupe} onClick={() => setDemande('supprimer')}>Supprimer cette saison</Btn>}
      <ConfirmDialog ouvert={demande !== null} titre={demande === 'finir' ? 'La saison est finie ?' : 'Supprimer cette saison ?'} libelleConfirmer={demande === 'finir' ? 'C’est fini' : 'Supprimer'}
        texte={demande === 'finir' ? 'Le champion entre au palmarès. Vérifie d’abord les visions et les cracks : sans verdict, ils valent zéro. Tu pourras rouvrir.' : 'Les pronos de tout le monde et le palmarès de l’année disparaissent.'}
        onAnnuler={() => setDemande(null)} onConfirmer={confirmer} />
    </div>
  )
}
