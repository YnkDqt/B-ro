import { useState } from 'react'
import { joueurDe } from '../groupes/joueurs.js'
import { enregistrerProno } from '../noyau/base-pronos.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Choix, ConfirmDialog, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { BONUS, CASES, casesRemplies, CRACKS, mettreBonus, NB_BAS, NB_HAUT, PRONO_VIDE } from './calcul.js'
import { Places } from './Places.jsx'

/** Remplir un championnat, en une ou plusieurs fois. params : { championnat (lu en base), joueur }. */
export function PageProno({ app, params }) {
  const { groupe, moi, retour } = app
  const { championnat: c, joueur } = params
  const oublier = useOublier()
  const [p, setP] = useSaisie('p', () => { const lu = c.pronos.find((x) => x.joueur === joueur); return lu?.haut ? { haut: lu.haut, bas: lu.bas, visions: lu.visions, cracks: lu.cracks } : PRONO_VIDE })
  const [change, setChange] = useSaisie('change', false)
  const [sortir, setSortir] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction(() => { oublier(); retour() })
  const maj = (champs) => { setErreur(null); setChange(true); setP((x) => ({ ...x, ...champs })) }
  const reste = CASES - casesRemplies(p)
  const vision = (v, i) => (
    <div key={i} className="pile">
      <Field libelle={`${i < 3 ? 'Positif' : 'Négatif'} ${(i % 3) + 1}`} maxLength={200} autoComplete="off" value={v.texte} placeholder={i < 3 ? 'Termine dans les 7 premiers' : 'Moins de 15 buts'} onChange={(e) => maj({ visions: p.visions.map((x, k) => (k === i ? { ...x, texte: e.target.value } : x)) })} />
      {v.texte.trim() && <Choix libelle={`Bonus ${i + 1}`} options={BONUS} valeur={v.bonus} onChange={(bonus) => maj({ visions: mettreBonus(p.visions, i, bonus) })} />}
    </div>
  )
  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={() => (change ? setSortir(true) : retour())}>Retour</Btn>}>{c.nom}</PageTitle>
      <p className="discret">{joueur === moi.id ? 'Tes pronos restent secrets jusqu’à la date limite.' : `Tu remplis pour ${joueurDe(groupe, joueur)?.nom}.`} {reste ? `Encore ${reste} case${reste > 1 ? 's' : ''}, tu peux y revenir.` : 'Tout est rempli.'}</p>
      <h2>Les {NB_HAUT} premiers</h2>
      <Places libelle="Les premiers" equipes={c.equipes} prises={p.bas} choix={p.haut} onChange={(haut) => maj({ haut })} />
      <h2>Les {NB_BAS} derniers</h2>
      <Places libelle="Les derniers" equipes={c.equipes} prises={p.haut} choix={p.bas} debut={c.equipes.length - NB_BAS + 1} onChange={(bas) => maj({ bas })} />
      <h2>Tes visions</h2>
      <p className="discret">1 point chacune. Mets des chiffres, pour qu’on ne discute pas à la fin. Un gros coup (x4, personne n’y croit) et un plat du pied (x2, on le savait tous) par championnat.</p>
      {p.visions.map(vision)}
      <h2>Les cracks</h2>
      <Question titre="2 points chacun">
        {CRACKS.map((titre, i) => <Field key={titre} libelle={titre} maxLength={60} autoComplete="off" value={p.cracks[i]} onChange={(e) => maj({ cracks: p.cracks.map((x, k) => (k === i ? e.target.value : x)) })} />)}
      </Question>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={() => agir(enregistrerProno(c.id, joueur, p))}>Enregistrer</Btn>
      <ConfirmDialog ouvert={sortir} titre="Sortir sans enregistrer ?" texte="Ce que tu viens de changer sera perdu." libelleConfirmer="Sortir" onAnnuler={() => setSortir(false)} onConfirmer={() => { oublier(); retour() }} />
    </div>
  )
}
