import { useState } from 'react'
import { nommer } from '../groupes/joueurs.js'
import { jugerPronos } from '../noyau/base-pronos.js'
import { ilYA } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Erreur } from '../ui/atomes.jsx'
import { classementChampionnat, CRACKS, NB_BAS, verdict } from './calcul.js'
import { LignesPronos } from './LignesPronos.jsx'
import { SaisirReel } from './SaisirReel.jsx'

const VERDICTS = [{ id: false, nom: 'Raté' }, { id: true, nom: 'Réussi' }]
const SIGLES = { 4: 'Gros coup x4', 2: 'Plat du pied x2' }
const plus = (n) => (n ? `+${n}` : n ?? '')

/** Un championnat révélé : qui le gagne, et le détail du joueur touché. N'importe qui tient les comptes. */
export function VueChampionnat({ saison, championnat: c, app, relire }) {
  const { groupe, moi } = app
  const [saisir, setSaisir] = useState(false)
  const lignes = classementChampionnat(c, saison.joueurs)
  const [joueur, setJoueur] = useState(saison.joueurs.includes(moi.id) ? moi.id : lignes[0].joueur)
  const { agir, erreur, occupe } = useAction(relire)
  const p = c.pronos.find((x) => x.joueur === joueur)
  const ecrire = !saison.fini_le && !groupe.archive_le
  const auteur = groupe.joueurs.find((j) => c.maj_par && j.user_id === c.maj_par)
  const juger = (cle) => (juste) => agir(jugerPronos(c.id, verdict(c.pronos, joueur, cle, p.verdicts[cle] === juste ? null : juste)))

  const place = (debut) => (equipe, i, points) => {
    const vraie = c.reel && c.reel.indexOf(equipe) + 1
    return (
      <li key={i} className="place">
        <span className="gros">{debut + i}</span><b>{equipe || 'Rien'}</b>
        {equipe && vraie > 0 && <span className="discret">{vraie === debut + i ? 'Pile' : `En vrai ${vraie}${vraie === 1 ? 'er' : 'e'}`}</span>}
        <span className="fort pronos__points">{plus(points)}</span>
      </li>
    )
  }
  const jugement = (cle, titre, texte, points) => (
    <div key={cle} className="prono">
      <span className="discret">{titre}</span>
      <div className="prono__texte"><b>{texte}</b><span className="fort pronos__points">{plus(points)}</span></div>
      {ecrire && <Choix libelle={`${titre} : ${texte}`} options={VERDICTS} valeur={p.verdicts[cle]} onChange={(v) => { if (!occupe) juger(cle)(v) }} />}
    </div>
  )
  const visions = p?.haut && p.visions.map((v, i) => v.texte && jugement(`v${i}`, `${i < 3 ? 'Positif' : 'Négatif'}${SIGLES[v.bonus] ? `, ${SIGLES[v.bonus]}` : ''}`, v.texte, p.points.visions[i])).filter(Boolean)
  const cracks = p?.haut && p.cracks.map((x, i) => x && jugement(`c${i}`, CRACKS[i], x, p.points.cracks[i])).filter(Boolean)

  if (saisir) return <SaisirReel championnat={c} onFermer={() => setSaisir(false)} onFini={() => { setSaisir(false); relire() }} />
  return (
    <>
      <LignesPronos lignes={lignes} app={app} choisi={joueur} onChoix={setJoueur} />
      {ecrire && <Btn variante={c.reel ? 'secondaire' : 'primaire'} onClick={() => setSaisir(true)}>{c.reel ? 'Mettre à jour le vrai classement' : 'Entrer le vrai classement'}</Btn>}
      {c.maj_le && <p className="discret">Comptes tenus par {auteur ? nommer(groupe, moi.id, 'toi')(auteur.id) : 'un ancien membre'}, {ilYA(c.maj_le)}.</p>}
      <Erreur>{erreur}</Erreur>
      <h2>{joueur === moi.id ? 'Tes pronos' : `Les pronos de ${nommer(groupe, moi.id)(joueur)}`}</h2>
      {!p ? <p className="discret">Rien n’a été rempli ici.</p> : (
        <div className="pronos__colonnes">
          <div className="pile">
            <ol className="places" aria-label="Les premiers">{p.haut.map((e, i) => place(1)(e, i, p.points.haut[i]))}</ol>
            <ol className="places" aria-label="Les derniers">{p.bas.map((e, i) => place(c.equipes.length - NB_BAS + 1)(e, i, p.points.bas[i]))}</ol>
          </div>
          <div className="pile">{visions}{cracks}</div>
        </div>
      )}
    </>
  )
}
