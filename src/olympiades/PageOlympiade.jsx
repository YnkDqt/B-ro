import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { FormerEquipes } from '../groupes/FormerEquipes.jsx'
import { joueurDe, joueursActifs } from '../groupes/joueurs.js'
import { enregistrerOlympiade } from '../noyau/base-olympiades.js'
import { jourLocal } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { erreurOlympiade } from './calcul.js'

/** Monter une olympiade : son nom, ses dates, qui vient, les équipes. params.id : en changer une, même en cours. */
export function PageOlympiade({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const avant = donnees.olympiades.find((o) => o.id === params.id)
  const oublier = useOublier()
  const [s, setS] = useSaisie('s', () => avant ?? { id: null, nom: '', debut: jourLocal(), fin: jourLocal(), participants: joueursActifs(groupe, moi.id).map((j) => j.id), equipes: [] })
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((id) => { oublier(); recharger(); if (avant) retour(); else allerA('programme', { id }) })
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }
  const actifs = joueursActifs(groupe, moi.id)
  // Qui est parti depuis reste affiché tant qu'on ne l'enlève pas.
  const joueurs = [...actifs, ...s.participants.filter((id) => !actifs.some((j) => j.id === id)).map((id) => joueurDe(groupe, id)).filter(Boolean)]

  const participer = (id) => maj(s.participants.includes(id)
    ? { participants: s.participants.filter((x) => x !== id), equipes: s.equipes.map((e) => ({ ...e, joueurs: e.joueurs.filter((x) => x !== id) })) }
    : { participants: [...s.participants, id] })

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
        {s.equipes.length === 0 && <p className="discret">Sans équipe ici, tu pourras quand même en former à chaque épreuve.</p>}
        <FormerEquipes joueurs={joueurs.filter((j) => s.participants.includes(j.id))} equipes={s.equipes} sans="Sans équipe" onChange={(equipes) => maj({ equipes })} />
      </Question>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{avant ? 'Enregistrer' : 'Passer au programme'}</Btn>
    </div>
  )
}
