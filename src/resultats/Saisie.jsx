import { useState } from 'react'
import { moyenne, texteDelta, variationsElo, ELO_DEPART } from '../classements/elo.js'
import { Btn, Tuile } from '../ui/atomes.jsx'
import { campsDepuisPlaces, erreurPlaces, rangsDeCompetition } from './places.js'
import { construireCamps, dernieresEquipes, erreurSaisie } from './regles.js'
import { SaisieLibre } from './SaisieLibre.jsx'

const vides = (taille) => [Array(taille).fill(''), Array(taille).fill('')]

/**
 * Saisie rapide : discipline, format, équipes, qui a gagné, score des perdants.
 * Deux formes : équipes (1 contre 1, 2 contre 2) ou chacun pour soi (2 à 8 joueurs, ex æquo à toute place).
 * initial (correction) : { disciplineId, equipes, gagnant, scores } ou { disciplineId, places }.
 */
export function Saisie({ groupe, userId, resultats, elo, initial, libelleBouton = 'Enregistrer', onValider }) {
  const disciplines = groupe.disciplines.filter((d) => d.mode !== 'performance' && (!d.archivee || d.id === initial?.disciplineId))
  const joueurs = groupe.joueurs.filter((j) => j.actif)
  const moi = groupe.joueurs.find((j) => j.user_id === userId)?.id ?? ''
  const [disciplineId, setDisciplineId] = useState(initial?.disciplineId ?? disciplines[0]?.id)
  const [equipes, setEquipes] = useState(initial?.equipes ?? [[moi], ['']])
  const [gagnant, setGagnant] = useState(initial?.gagnant ?? null)
  const [scores, setScores] = useState(initial?.scores ?? [null, null])
  const [places, setPlaces] = useState(initial?.places ?? null) // null = équipes
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  const discipline = disciplines.find((d) => d.id === disciplineId)
  const sv = discipline?.score_victoire ?? null
  const taille = equipes[0].length
  const memes = dernieresEquipes(resultats, disciplineId, moi)
  const nomDe = (id) => groupe.joueurs.find((j) => j.id === id)?.nom ?? '?'
  const nomEquipe = (e) => (e.some((j) => !j) ? 'À compléter' : e.map(nomDe).join(' et '))
  const eloDe = (id) => Number(elo.find((x) => x.joueur_id === id && x.discipline_id === disciplineId)?.valeur ?? ELO_DEPART)
  const perdant = gagnant === 0 ? 1 : gagnant === 1 ? 0 : null

  function choisirFormat(t) {
    if (t === 'libre') return setPlaces([{ joueur: moi, place: 1, score: null }, { joueur: '', place: 2, score: null }])
    setPlaces(null)
    setEquipes(t === 'memes' ? memes : (() => { const v = vides(t); v[0][0] = moi; return v })())
    setGagnant(null)
  }
  function choisirJoueur(e, s, id) {
    setEquipes((eq) => eq.map((x, i) => (i === e ? x.map((y, k) => (k === s ? id : y)) : x)))
  }
  function choisirGagnant(g) {
    setGagnant(g)
    setScores(sv && g !== 'egalite' ? (g === 0 ? [sv, null] : [null, sv]) : [null, null])
  }
  function choisirScorePerdant(n) {
    setScores((s) => s.map((x, i) => (i === perdant ? (x === n ? null : n) : x)))
  }

  const pret = erreurSaisie({ equipes, gagnant }) === null
  const apercu = pret && gagnant !== 'egalite'
    ? variationsElo(equipes.map((e, i) => ({ moy: moyenne(e.map(eloDe)), rang: gagnant === i ? 1 : 2 })))
    : null
  const apercuLibre = places && !erreurPlaces(places)
    ? variationsElo(places.map((p, i) => ({ moy: eloDe(p.joueur), rang: rangsDeCompetition(places)[i] })))
    : null
  const resume = gagnant === null ? '' : gagnant === 'egalite' ? ' (égalité)' : scores.some((s) => s !== null) ? ` ${scores.map((s) => s ?? '–').join(' / ')}` : ''

  async function enregistrer() {
    const msg = places ? erreurPlaces(places) : erreurSaisie({ equipes, gagnant })
    if (msg) return setErreur(msg)
    setOccupe(true)
    const err = await onValider(disciplineId, places ? campsDepuisPlaces(places) : construireCamps({ equipes, gagnant, scores }))
    setOccupe(false)
    setErreur(err)
  }

  if (disciplines.length === 0) return <p className="discret">Ajoute d’abord une discipline dans la page du groupe.</p>

  return (
    <div className="pile saisie">
      <div className="choix" role="group" aria-label="Discipline">
        {disciplines.map((d) => (
          <Tuile key={d.id} titre={d.nom} actif={d.id === disciplineId} onClick={() => { setDisciplineId(d.id); setScores([null, null]); setGagnant(null) }} />
        ))}
      </div>
      <div className="choix" role="group" aria-label="Format">
        <Tuile titre="1 contre 1" actif={!places && taille === 1} onClick={() => choisirFormat(1)} />
        <Tuile titre="2 contre 2" actif={!places && taille === 2} onClick={() => choisirFormat(2)} />
        <Tuile titre="Chacun pour soi" actif={Boolean(places)} onClick={() => choisirFormat('libre')} />
        {memes && <Tuile titre="Mêmes équipes" onClick={() => choisirFormat('memes')} />}
      </div>

      {places ? (
        <>
          <SaisieLibre places={places} setPlaces={setPlaces} joueurs={joueurs} />
          {apercuLibre && (
            <p className="discret">Une fois confirmé par un autre joueur : {places.map((p, i) => (
              <span key={i}>{i > 0 && ', '}<b>{nomDe(p.joueur)}</b> <span className={`chiffre ${apercuLibre[i] > 0.5 ? 'ok' : apercuLibre[i] < -0.5 ? 'ko' : ''}`}>{texteDelta(apercuLibre[i])}</span></span>
            ))}.</p>
          )}
        </>
      ) : (
      <>

      <div className="equipes">
        {equipes.map((e, i) => (
          <fieldset key={i} className="equipe">
            <legend>{i === 0 ? 'Équipe 1' : 'Équipe 2'}</legend>
            {e.map((j, s) => (
              <select key={s} aria-label={`Joueur ${s + 1}, équipe ${i + 1}`} value={j} onChange={(ev) => choisirJoueur(i, s, ev.target.value)}>
                <option value="">Choisir…</option>
                {joueurs.map((x) => (
                  <option key={x.id} value={x.id} disabled={x.id !== j && equipes.flat().includes(x.id)}>{x.nom}</option>
                ))}
              </select>
            ))}
          </fieldset>
        ))}
      </div>

      <span className="saisie__titre">Qui a gagné ?</span>
      <div className="duel">
        {equipes.map((e, i) => (
          <button key={i} type="button" className="duel__camp" aria-pressed={gagnant === i} onClick={() => choisirGagnant(i)}>
            <span className="duel__mot">{gagnant === i ? 'Gagné' : gagnant === null || gagnant === 'egalite' ? '' : 'Perdu'}</span>
            <b>{nomEquipe(e)}</b>
            {scores[i] !== null && <span className="duel__score">{scores[i]}</span>}
          </button>
        ))}
      </div>
      <Btn onClick={() => choisirGagnant('egalite')} aria-pressed={gagnant === 'egalite'}>Égalité</Btn>

      {gagnant !== null && gagnant !== 'egalite' && (
        sv ? (
          <>
            <span className="saisie__titre">Score des perdants <span className="discret">(facultatif)</span></span>
            <div className="pastilles">
              {Array.from({ length: Math.min(sv, 30) }, (_, n) => (
                <button key={n} type="button" className="pastille" aria-pressed={scores[perdant] === n} onClick={() => choisirScorePerdant(n)}>{n}</button>
              ))}
            </div>
          </>
        ) : (
          <div className="rangee">
            {equipes.map((e, i) => (
              <label key={i} className="champ score-libre">
                <span>Score {nomEquipe(e)}</span>
                <input inputMode="numeric" value={scores[i] ?? ''} placeholder="facultatif"
                  onChange={(ev) => { const v = ev.target.value.replace(/\D/g, '').slice(0, 5); setScores((s) => s.map((x, k) => (k === i ? (v === '' ? null : Number(v)) : x))) }} />
              </label>
            ))}
          </div>
        )
      )}

      {apercu && (
        <p className="discret">
          Une fois confirmé par l’équipe adverse : <b>{nomEquipe(equipes[gagnant])}</b> <span className="chiffre ok">{texteDelta(apercu[gagnant])}</span>,{' '}
          <b>{nomEquipe(equipes[perdant])}</b> <span className="chiffre ko">{texteDelta(apercu[perdant])}</span>.
        </p>
      )}
      </>
      )}
      {erreur && <p className="ko" role="alert">{erreur}</p>}
      <Btn variante="primaire" plein className="btn--grand" disabled={occupe} onClick={enregistrer}>
        {occupe ? 'Enregistrement…' : `${libelleBouton}${places ? '' : resume}`}
      </Btn>
    </div>
  )
}
