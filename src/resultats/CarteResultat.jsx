import { texteDelta } from '../classements/elo.js'
import { ilYA } from '../noyau/temps.js'
import { Btn } from '../ui/atomes.jsx'
import { droitsSur, equipesDe, texteScore } from './regles.js'

const ETIQUETTES = { confirme: null, en_attente: 'En attente', conteste: 'Contesté' }

export function CarteResultat({ resultat, groupe, userId, variations, onAction }) {
  const nomDe = (id) => groupe.joueurs.find((j) => j.id === id)?.nom ?? '?'
  const nomUser = (uid) => groupe.joueurs.find((j) => j.user_id === uid)?.nom ?? 'quelqu’un'
  const discipline = groupe.disciplines.find((d) => d.id === resultat.discipline_id)?.nom ?? 'Discipline'
  const equipes = equipesDe(resultat)
  const camps = [...resultat.camps].sort((a, b) => a.numero - b.numero)
  const score = texteScore(resultat)
  const droits = droitsSur(resultat, groupe.joueurs, userId)
  const deltas = variations.filter((v) => v.resultat_id === resultat.id)
  const deltaDe = (equipe) => deltas.find((v) => equipe.includes(v.joueur_id))?.delta
  const egalite = camps.every((c) => c.rang === camps[0].rang)
  const etiquette = droits.peutConfirmer ? 'À toi de confirmer' : ETIQUETTES[resultat.statut]
  const ton = droits.peutConfirmer ? 'carte--accent' : resultat.statut === 'conteste' ? 'carte--alerte' : ''

  return (
    <section className={`carte ${ton}`}>
      <div className="carte__entete">
        <span className="carte__titre">{etiquette ?? discipline}</span>
        <span className="discret">{etiquette ? `${discipline} · ` : ''}{ilYA(resultat.joue_le)}</span>
      </div>
      <div className="match">
        <span className={`match__camp${camps[0].rang === 1 && !egalite ? ' match__camp--gagnant' : ''}`}>{equipes[0].map(nomDe).join(' et ')}</span>
        <span className="match__score">{score ? score.split(' / ').map((s, i) => <span key={i}>{i > 0 && <span className="barre-oblique"> / </span>}{s}</span>) : <span className="barre-oblique">/</span>}</span>
        <span className={`match__camp match__camp--droite${camps[1]?.rang === 1 && !egalite ? ' match__camp--gagnant' : ''}`}>{(equipes[1] ?? []).map(nomDe).join(' et ')}</span>
      </div>
      <p className="discret">
        {resultat.statut === 'confirme' && deltas.length > 0 && equipes.map((e, i) => (
          <span key={i}>{i > 0 && ' · '}{e.map(nomDe).join(' et ')} <span className={`chiffre ${deltaDe(e) > 0 ? 'ok' : deltaDe(e) < 0 ? 'ko' : ''}`}>{texteDelta(deltaDe(e) ?? 0)}</span></span>
        ))}
        {resultat.statut === 'confirme' && egalite && ' (égalité)'}
        {resultat.statut === 'en_attente' && `Saisi par ${resultat.saisi_par === userId ? 'toi' : nomUser(resultat.saisi_par)}. ${droits.peutConfirmer ? 'Si c’est juste, confirme.' : 'Un adversaire doit confirmer.'}`}
        {resultat.statut === 'conteste' && `Contesté${resultat.motif ? ` : « ${resultat.motif} »` : ''}. À corriger ou annuler.`}
      </p>
      {(droits.peutConfirmer || droits.peutAnnuler || (droits.peutCorriger && resultat.statut !== 'en_attente')) && (
        <div className="rangee">
          {droits.peutConfirmer && <Btn variante="primaire" className="rangee__plein" onClick={() => onAction('confirmer', resultat)}>Confirmer</Btn>}
          {droits.peutConfirmer && <Btn className="rangee__plein" onClick={() => onAction('contester', resultat)}>Contester</Btn>}
          {droits.peutCorriger && resultat.statut !== 'en_attente' && <Btn onClick={() => onAction('corriger', resultat)}>Corriger</Btn>}
          {droits.peutAnnuler && <Btn variante="danger" onClick={() => onAction('annuler', resultat)}>Annuler</Btn>}
        </div>
      )}
    </section>
  )
}
