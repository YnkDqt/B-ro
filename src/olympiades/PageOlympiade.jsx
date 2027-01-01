import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueurDe, joueursActifs } from '../groupes/joueurs.js'
import { enregistrerOlympiade } from '../noyau/base-olympiades.js'
import { jourLocal } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { melanger } from '../parties/tirage.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { erreurOlympiade } from './calcul.js'

const NOMBRES = [0, 2, 3, 4, 5, 6].map((n) => ({ id: n, nom: n ? String(n) : 'Sans équipe' }))
const numeroter = (nb, avant = []) => Array.from({ length: nb }, (_, i) => avant[i] ?? { nom: `Équipe ${i + 1}`, joueurs: [] })

/** Monter une olympiade : son nom, ses dates, qui vient, les équipes. params.id : en changer une, même en cours. */
export function PageOlympiade({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const avant = donnees.olympiades.find((o) => o.id === params.id)
  const [s, setS] = useState(() => avant ?? { id: null, nom: '', debut: jourLocal(), fin: jourLocal(), participants: joueursActifs(groupe, moi.id).map((j) => j.id), equipes: [] })
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { recharger(); if (avant) retour(); else allerA('programme', { id }) })
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }
  const actifs = joueursActifs(groupe, moi.id)
  // Qui est parti depuis reste affiché tant qu'on ne l'enlève pas.
  const joueurs = [...actifs, ...s.participants.filter((id) => !actifs.some((j) => j.id === id)).map((id) => joueurDe(groupe, id)).filter(Boolean)]
  const sans = s.equipes.length ? s.participants.filter((id) => !s.equipes.some((e) => e.joueurs.includes(id))).length : 0

  const participer = (id) => maj(s.participants.includes(id)
    ? { participants: s.participants.filter((x) => x !== id), equipes: s.equipes.map((e) => ({ ...e, joueurs: e.joueurs.filter((x) => x !== id) })) }
    : { participants: [...s.participants, id] })
  const changer = (i, champs) => maj({ equipes: s.equipes.map((e, k) => (k === i ? { ...e, ...champs } : e)) })
  const rejoindre = (i) => (id) => changer(i, { joueurs: s.equipes[i].joueurs.includes(id) ? s.equipes[i].joueurs.filter((x) => x !== id) : [...s.equipes[i].joueurs, id] })
  const tirer = () => { const ordre = melanger(s.participants); maj({ equipes: s.equipes.map((e, i) => ({ ...e, joueurs: ordre.filter((_, k) => k % s.equipes.length === i) })) }) }

  function enregistrer() {
    const msg = erreurOlympiade(s)
    if (msg) return setErreur(msg)
    agir(enregistrerOlympiade(groupe.id, { ...s, equipes: s.equipes.map((e) => ({ nom: e.nom.trim(), joueurs: e.joueurs })) }))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{avant ? 'Changer l’olympiade' : 'Des olympiades'}</PageTitle>
      {!avant && <p className="discret">Plusieurs épreuves, un seul classement. Le programme vient juste après, et il peut changer jusqu’au bout.</p>}
      <Field libelle="Son nom" maxLength={40} value={s.nom} placeholder="Week-end à la mer" onChange={(e) => maj({ nom: e.target.value })} />
      <div className="duo">
        <Field libelle="Du" type="date" value={s.debut} onChange={(e) => maj({ debut: e.target.value, ...(s.fin < e.target.value && { fin: e.target.value }) })} />
        <Field libelle="Au" type="date" min={s.debut} value={s.fin} onChange={(e) => maj({ fin: e.target.value })} />
      </div>
      <Question titre="Qui vient ?">
        <Puces joueurs={joueurs} choisis={s.participants} libelle="Participants" onChoix={participer} />
        <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
        {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      </Question>
      <Question titre="Des équipes pour tout le week-end ?">
        <Choix libelle="Nombre d’équipes" options={NOMBRES} valeur={s.equipes.length} onChange={(n) => maj({ equipes: numeroter(n, s.equipes) })} />
        {s.equipes.length === 0 ? <p className="discret">Tu pourras quand même former des équipes différentes à chaque épreuve.</p> : <Btn onClick={tirer}>Tirer les équipes au sort</Btn>}
      </Question>
      {s.equipes.map((e, i) => (
        <div key={i} className="equipe" style={styleJoueur(joueurDe(groupe, e.joueurs[0]))}>
          <Field libelle={`Nom de l’équipe ${i + 1}`} maxLength={30} value={e.nom} onChange={(x) => changer(i, { nom: x.target.value })} />
          <Puces joueurs={joueurs.filter((j) => s.participants.includes(j.id))} choisis={e.joueurs} pris={s.equipes.flatMap((x, k) => (k === i ? [] : x.joueurs))} libelle={`Membres de l’équipe ${i + 1}`} onChoix={rejoindre(i)} />
        </div>
      ))}
      {sans > 0 && <p className="discret">{sans} {sans > 1 ? 'personnes ne sont' : 'personne n’est'} dans aucune équipe.</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{avant ? 'Enregistrer' : 'Passer au programme'}</Btn>
    </div>
  )
}
