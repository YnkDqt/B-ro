import { Btn } from '../ui/atomes.jsx'

/** Liste « chacun pour soi » : un joueur par ligne, sa place (ex æquo permis), score facultatif. */
export function SaisieLibre({ places, setPlaces, joueurs }) {
  const maj = (i, champs) => setPlaces((ps) => ps.map((p, k) => (k === i ? { ...p, ...champs } : p)))
  const pris = places.map((p) => p.joueur)
  return (
    <div className="pile">
      <span className="saisie__titre">Classement de la partie <span className="discret">(même place = ex æquo)</span></span>
      {places.map((p, i) => (
        <div key={i} className="place">
          <select className="select place__rang" aria-label={`Place du joueur ${i + 1}`} value={p.place}
            onChange={(e) => maj(i, { place: Number(e.target.value) })}>
            {places.map((_, n) => <option key={n} value={n + 1}>{n + 1}</option>)}
          </select>
          <select className="select place__joueur" aria-label={`Joueur ${i + 1}`} value={p.joueur} onChange={(e) => maj(i, { joueur: e.target.value })}>
            <option value="">Choisir…</option>
            {joueurs.map((j) => <option key={j.id} value={j.id} disabled={j.id !== p.joueur && pris.includes(j.id)}>{j.nom}</option>)}
          </select>
          <input className="select place__score" inputMode="numeric" aria-label={`Score du joueur ${i + 1} (facultatif)`} placeholder="Score"
            value={p.score ?? ''} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); maj(i, { score: v === '' ? null : Number(v) }) }} />
          {places.length > 2 && (
            <button type="button" className="btn btn--secondaire place__retirer" aria-label={`Retirer le joueur ${i + 1}`}
              onClick={() => setPlaces((ps) => ps.filter((_, k) => k !== i))}>×</button>
          )}
        </div>
      ))}
      {places.length < 8 && (
        <Btn onClick={() => setPlaces((ps) => [...ps, { joueur: '', place: ps.length + 1, score: null }])}>Ajouter un joueur</Btn>
      )}
    </div>
  )
}
