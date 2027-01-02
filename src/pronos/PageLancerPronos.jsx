import { useId, useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueursActifs, joueursAvec } from '../groupes/joueurs.js'
import { enregistrerSaison } from '../noyau/base-pronos.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { champDate, lireEquipes, saisonSuivante } from './calcul.js'
import { CHAMPIONNATS } from './championnats.js'

const enTexte = (c) => ({ id: c.id, nom: c.nom, texte: c.equipes.join('\n') })

/** Lancer une saison, ou changer ses réglages avant la date limite. params.saison : la saison lue en base ; params.modele : la précédente, pour ses équipes. */
export function PageLancerPronos({ app, params }) {
  const { groupe, moi, allerA, retour, recharger } = app
  const avant = params.saison
  const oublier = useOublier()
  const [s, setS] = useSaisie('s', () => {
    if (avant) return { nom: avant.nom, limite: champDate(avant.limite), joueurs: avant.joueurs, championnats: avant.championnats.map(enTexte) }
    const { nom, limite } = saisonSuivante()
    return { nom, limite: champDate(limite), joueurs: joueursActifs(groupe, moi.id).map((j) => j.id), championnats: (params.modele?.championnats ?? CHAMPIONNATS).map((c) => enTexte({ nom: c.nom, equipes: c.equipes })) }
  })
  const [ouvert, setOuvert] = useState(null)
  const [ajout, setAjout] = useState(false)
  const champ = useId()
  const { agir, erreur, setErreur, occupe } = useAction((id) => { oublier(); recharger(); if (avant) retour(); else allerA('saisonPronos', { id }) })
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }
  const majChampionnat = (i, champs) => maj({ championnats: s.championnats.map((c, k) => (k === i ? { ...c, ...champs } : c)) })
  const joueurs = joueursAvec(groupe, moi.id, s.joueurs)

  function enregistrer() {
    if (s.nom.trim().length < 2) return setErreur('Donne un nom à la saison, comme « 27/28 ».')
    if (!s.limite || new Date(s.limite) <= new Date()) return setErreur('Choisis une date limite à venir.')
    if (s.joueurs.length < 2) return setErreur('Il faut au moins deux joueurs.')
    const championnats = s.championnats.map((c) => ({ id: c.id, nom: c.nom.trim(), equipes: lireEquipes(c.texte) }))
    if (!championnats.length) return setErreur('Garde au moins un championnat.')
    const faux = championnats.find((c) => c.nom.length < 2 || c.equipes.length < 12 || c.equipes.length > 30)
    if (faux) return setErreur(`${faux.nom || 'Un championnat'} : il faut un nom et de 12 à 30 équipes.`)
    agir(enregistrerSaison(groupe.id, { id: avant?.id ?? null, nom: s.nom.trim(), joueurs: s.joueurs, limite: new Date(s.limite).toISOString(), championnats }))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{avant ? 'Changer la saison' : 'Lancer une saison'}</PageTitle>
      <Field libelle="La saison" maxLength={20} value={s.nom} onChange={(e) => maj({ nom: e.target.value })} />
      <Field libelle="Date limite" type="datetime-local" value={s.limite} aide="Jusque-là, chacun remplit en secret. Ensuite tout se révèle et plus rien ne change." onChange={(e) => maj({ limite: e.target.value })} />
      <Question titre="Qui joue ?">
        <Puces joueurs={joueurs} choisis={s.joueurs} libelle="Joueurs" onChoix={(id) => maj({ joueurs: s.joueurs.includes(id) ? s.joueurs.filter((x) => x !== id) : [...s.joueurs, id] })} />
        <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
        {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      </Question>
      <Question titre="Les championnats">
        <p className="discret">{avant ? 'Une équipe par ligne :' : `Les équipes sont celles de ${params.modele?.nom ?? '26/27'} :`} corrige les montées et les descentes.</p>
        {s.championnats.map((c, i) => (
          <div key={c.id ?? i} className="carte">
            <div className="rangee pronos__championnat">
              <span><b>{c.nom || 'Sans nom'}</b> <span className="discret">{lireEquipes(c.texte).length} équipes</span></span>
              <Btn variante="lien" aria-expanded={ouvert === i} onClick={() => setOuvert(ouvert === i ? null : i)}>{ouvert === i ? 'Fermer' : 'Modifier'}</Btn>
            </div>
            {ouvert === i && (
              <>
                <Field libelle="Son nom" maxLength={30} value={c.nom} onChange={(e) => majChampionnat(i, { nom: e.target.value })} />
                <div className="champ">
                  <label htmlFor={champ}>Une équipe par ligne</label>
                  <textarea id={champ} rows={12} value={c.texte} onChange={(e) => majChampionnat(i, { texte: e.target.value })} />
                </div>
                <Btn variante="danger" onClick={() => { setOuvert(null); maj({ championnats: s.championnats.filter((_, k) => k !== i) }) }}>Enlever ce championnat</Btn>
              </>
            )}
          </div>
        ))}
        {s.championnats.length < 10 && <Btn variante="lien" onClick={() => { setOuvert(s.championnats.length); maj({ championnats: [...s.championnats, { nom: '', texte: '' }] }) }}>Un championnat de plus</Btn>}
      </Question>
      {avant && <p className="discret">Enlever un joueur ou un championnat efface ses pronos. Une équipe enlevée laisse une place vide chez ceux qui l’avaient mise.</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{avant ? 'Enregistrer' : 'Lancer la saison'}</Btn>
    </div>
  )
}
