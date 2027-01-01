import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { ilYA } from '../noyau/temps.js'
import { fondCamp } from '../ui/couleurs.js'
import { cotesDe, motStatut, ordreArrivee } from './phrases.js'

/** Un match : le gagnant prend sa couleur, la barre penche selon l'écart. */
export function BandeMatch({ resultat, groupe, moiId, onOuvrir }) {
  const { nul, a, b } = cotesDe(resultat)
  const nom = nommer(groupe, moiId, 'Toi')
  const avecScore = a.score !== null && b.score !== null
  const x = 50 + (nul ? 0 : avecScore ? Math.max(4, Math.min(16, (a.score - b.score) * 2.2)) : 8)
  const couleurs = (cote) => cote.joueurs.map((id) => joueurDe(groupe, id))
  const statut = motStatut(resultat, groupe, nommer(groupe, moiId))
  const ordre = ordreArrivee(resultat, nom)
  const jeu = groupe.disciplines.find((d) => d.id === resultat.discipline_id)?.nom
  return (
    <button type="button" className="bande" style={{ '--x': `${x}%` }} onClick={onOuvrir}>
      <span className="bande__haut"><span>{jeu}{nul && ', égalité'}{statut && `, ${statut}`}{resultat.photo_chemin && ', avec photo'}</span><span>{ilYA(resultat.joue_le)}</span></span>
      <span className="bande__corps" style={nul ? { background: fondCamp(couleurs(b)), color: 'var(--encre)' } : undefined}>
        <span className="bande__barre" />
        <span className="bande__couleur" style={{ background: fondCamp(couleurs(a), x) }} />
        <span className="bande__camp bande__camp--a"><span>{enumerer(a.joueurs.map(nom))}</span>{a.score !== null && <span className="gros">{a.score}</span>}</span>
        <span className="bande__camp bande__camp--b">{b.score !== null && <span className="gros">{b.score}</span>}<span>{enumerer(b.joueurs.map(nom))}</span></span>
      </span>
      {ordre && <span className="petit">{ordre}</span>}
    </button>
  )
}
