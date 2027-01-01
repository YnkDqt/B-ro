import { Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { tempsTape } from '../records/valeurs.js'
import { rangsDeCompetition } from './places.js'

/** Chacun pour soi : on touche les joueurs du premier au dernier ; « Ex æquo » colle un joueur au précédent. temps : une course, chaque place peut avoir le sien (champ temps, en texte). */
export function OrdreArrivee({ joueurs, places, temps, titre = 'Touche les joueurs, du premier au dernier', onChange }) {
  const rangs = rangsDeCompetition(places)
  const exaequo = (i) => i > 0 && places[i].place === places[i - 1].place
  // Les places se relisent toujours depuis la liste : chaque joueur suit le précédent ou partage sa place.
  const numeroter = (liste) => liste.reduce((faits, [p, colle], i) => [...faits, { ...p, place: i === 0 ? 1 : faits[i - 1].place + (colle ? 0 : 1) }], [])
  const avecColle = places.map((p, i) => [p, exaequo(i)])

  return (
    <Question titre={titre}>
      <Puces joueurs={joueurs.filter((j) => !places.some((p) => p.joueur === j.id))} libelle="Joueurs"
        onChoix={(id) => onChange(numeroter([...avecColle, [{ joueur: id, score: null }, false]]))} />
      {places.map((p, i) => {
        const j = joueurs.find((x) => x.id === p.joueur)
        return (
          <div key={p.joueur} className="arrivee" style={styleJoueur(j)}>
            <span className="gros">{rangs[i]}</span><b>{j?.nom ?? 'Ancien membre'}</b>
            {i > 0 && (
              <button type="button" className="btn btn--lien" onClick={() => onChange(numeroter(avecColle.map(([x, c], k) => [x, k === i ? !c : c])))}>
                {exaequo(i) ? 'Départager' : 'Ex æquo'}
              </button>
            )}
            <button type="button" className="btn btn--lien" onClick={() => onChange(numeroter(avecColle.filter((_, k) => k !== i)))}>Retirer</button>
            {temps && <input className="arrivee__temps" aria-label={`Temps : ${j?.nom ?? 'Ancien membre'}`} inputMode="numeric" autoComplete="off" placeholder="Son temps" value={p.temps ?? ''} onChange={(e) => onChange(places.map((x, k) => (k === i ? { ...x, temps: tempsTape(e.target.value) } : x)))} />}
          </div>
        )
      })}
    </Question>
  )
}
