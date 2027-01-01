import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueursActifs } from '../groupes/joueurs.js'
import { enregistrerPalmares } from '../noyau/base-pronos.js'
import { useAction } from '../noyau/useAction.js'
import { lireNombre } from '../records/valeurs.js'
import { Btn, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { saisonPassee } from './calcul.js'

const texte = (n) => String(n).replace('.', ',')

/** Une année passée : seulement le classement, pour garder l'histoire. params.saison : à corriger. */
export function PagePalmares({ app, params }) {
  const { groupe, moi, donnees, retour, recharger } = app
  const avant = params.saison
  const [nom, setNom] = useState(avant?.nom ?? saisonPassee(donnees.pronos))
  const [lignes, setLignes] = useState(() => {
    if (avant) return avant.classement.map((l) => ({ joueur: l.joueur, titres: texte(l.titres), points: texte(l.points) }))
    const derniere = donnees.pronos.find((s) => !s.limite)
    return (derniere?.joueurs ?? []).map((joueur) => ({ joueur, titres: '', points: '' }))
  })
  const [ajout, setAjout] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction(() => { recharger(); retour() })
  const connus = joueursActifs(groupe, moi.id)
  const joueurs = [...connus, ...groupe.joueurs.filter((j) => lignes.some((l) => l.joueur === j.id) && !connus.some((c) => c.id === j.id))]
  const changer = (fn) => { setErreur(null); setLignes(fn) }
  const maj = (joueur, champs) => changer(lignes.map((l) => (l.joueur === joueur ? { ...l, ...champs } : l)))

  function enregistrer() {
    if (nom.trim().length < 2) return setErreur('Écris la saison, comme « 24/25 ».')
    if (!lignes.length) return setErreur('Choisis qui jouait cette année-là.')
    const palmares = lignes.map((l) => ({ joueur: l.joueur, titres: l.titres.trim() ? lireNombre(l.titres) : 0, points: l.points.trim() ? lireNombre(l.points) : 0 }))
    if (palmares.some((l) => l.titres === null || l.points === null || !Number.isInteger(l.titres))) return setErreur('Un des nombres n’est pas bon.')
    if (palmares.every((l) => l.titres + l.points === 0)) return setErreur('Écris au moins les points du champion.')
    agir(enregistrerPalmares(groupe.id, avant?.id ?? null, nom.trim(), palmares))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{avant ? 'Corriger l’année' : 'Une année passée'}</PageTitle>
      <p className="discret">Le champion est celui qui a gagné le plus de championnats, puis le plus de points.</p>
      <Field libelle="La saison" maxLength={20} value={nom} onChange={(e) => { setErreur(null); setNom(e.target.value) }} />
      <Question titre="Qui jouait ?">
        <Puces joueurs={joueurs} choisis={lignes.map((l) => l.joueur)} libelle="Joueurs" onChoix={(id) => changer(lignes.some((l) => l.joueur === id) ? lignes.filter((l) => l.joueur !== id) : [...lignes, { joueur: id, titres: '', points: '' }])} />
        <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
        {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      </Question>
      {lignes.map((l) => {
        const j = groupe.joueurs.find((x) => x.id === l.joueur)
        return (
          <div key={l.joueur} className="equipe" style={styleJoueur(j)}>
            <b>{j?.nom ?? 'Ancien membre'}</b>
            <div className="pronos__nombres">
              <Field libelle="Championnats gagnés" inputMode="numeric" autoComplete="off" value={l.titres} placeholder="0" onChange={(e) => maj(l.joueur, { titres: e.target.value })} />
              <Field libelle="Points" inputMode="decimal" autoComplete="off" value={l.points} placeholder="0" onChange={(e) => maj(l.joueur, { points: e.target.value })} />
            </div>
          </div>
        )
      })}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>Enregistrer</Btn>
    </div>
  )
}
