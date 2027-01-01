import { useState } from 'react'
import { Rangs } from '../classements/PageClassement.jsx'
import { lignesPoints } from '../classements/lignes.js'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { supprimerConcours } from '../noyau/base-concours.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useAction } from '../noyau/useAction.js'
import { useEcranAllume } from '../noyau/useEcranAllume.js'
import { Btn, ConfirmDialog, Empty, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { classement } from './calcul.js'
import { useConcours } from './useConcours.js'
import { VueAnimateur } from './VueAnimateur.jsx'
import { VueJoueur } from './VueJoueur.jsx'

/** Un concours en direct : l'animateur mène, les joueurs répondent, et tout se relit à la fin. params.id : le concours. */
export function PageConcours({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, retour, recharger } = app
  const { concours: c, erreur: erreurLecture, relire } = useConcours(params.id)
  const [supprimer, setSupprimer] = useState(false)
  const { agir, erreur, occupe } = useAction(() => { recharger(); allerA('accueil') })
  useEcranAllume()
  if (erreurLecture) return <div className="page"><Empty titre="Concours introuvable." texte={messageErreur(erreurLecture)} action={<Btn onClick={() => { recharger(); allerA('accueil') }}>Accueil</Btn>} /></div>
  if (!c) return <div className="page page--saisie"><p className="discret">Chargement…</p></div>

  const nom = nommer(groupe, moi.id, 'Toi')
  const nomDe = (camp) => camp.nom || enumerer(camp.joueurs.map(nom))
  const joueurDuCamp = (camp) => joueurDe(groupe, camp.joueurs[0])
  const fini = c.statut === 'fini'
  const rangs = classement(c.camps)
  const tete = rangs[0].total > 0 ? rangs.filter((k) => k.rang === 1) : []
  const qui = enumerer(tete.map(nomDe))
  const animateur = groupe.joueurs.find((j) => j.user_id === c.anime_par)
  const olympiade = donnees.olympiades.find((o) => o.epreuves.some((e) => e.id === c.epreuve_id))
  const peutSupprimer = !groupe.archive_le && (c.anime || groupe.membres.some((x) => x.user_id === userId && x.role === 'proprietaire'))

  const podium = (fini || tete.length > 0) && (
    <section className="pile">
      <h2>{fini ? 'Le classement' : 'Pour l’instant'}</h2>
      {c.anime && !fini && <p className="discret">Les points pas encore révélés ne se voient que chez toi.</p>}
      <Rangs lignes={lignesPoints(rangs.map((k) => ({ joueur: k.joueurs[0], nom: k.nom || k.joueurs.length > 1 ? nomDe(k) : undefined, rang: k.rang, points: k.total })))} app={app} />
    </section>
  )

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{c.nom}</PageTitle>
      <p className="discret">{c.anime ? 'Tu animes' : `Animé par ${animateur?.nom ?? 'un ancien membre'}`}. {c.camps.length} {c.camps.some((k) => k.joueurs.length > 1) ? 'équipes' : 'joueurs'}, {c.questions.length} question{c.questions.length > 1 ? 's' : ''}.</p>
      {fini && tete.length > 0 && (
        <div className="affiche" style={styleJoueur(joueurDuCamp(tete[0]))}>
          <span>C’est fini</span>
          <h1>{tete.some((k) => k.nom) ? `Victoire : ${qui}` : `${qui} ${tete.flatMap((k) => k.joueurs).length > 1 ? 'gagnent' : tete[0].joueurs[0] === moi.id ? 'gagnes' : 'gagne'}`}</h1>
        </div>
      )}
      {(fini || !c.anime) && podium}
      {olympiade && fini && <Btn variante="primaire" onClick={() => allerA('programme', { id: olympiade.id })}>Voir l’olympiade</Btn>}
      {c.anime && !fini ? <VueAnimateur concours={c} app={app} relire={relire} nomDe={nomDe} joueurDuCamp={joueurDuCamp} /> : <VueJoueur concours={c} relire={relire} nomDe={nomDe} joueurDuCamp={joueurDuCamp} />}
      {c.anime && !fini && podium}
      <Erreur>{erreur}</Erreur>
      {c.anime && !fini && <Btn onClick={() => allerA('animer', { concours: c })}>Changer le nom, les joueurs ou les équipes</Btn>}
      {peutSupprimer && <Btn variante="danger" disabled={occupe} onClick={() => setSupprimer(true)}>Supprimer le concours</Btn>}
      <ConfirmDialog ouvert={supprimer} titre="Supprimer le concours ?" texte={fini ? 'Les questions et les réponses disparaissent. Le résultat déjà compté reste.' : 'Les questions et les réponses disparaissent, et rien n’est compté.'} libelleConfirmer="Supprimer" onAnnuler={() => setSupprimer(false)} onConfirmer={() => { setSupprimer(false); agir(supprimerConcours(c.id)) }} />
    </div>
  )
}
