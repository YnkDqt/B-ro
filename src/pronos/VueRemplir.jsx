import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { CASES, quand } from './calcul.js'

/** Avant la date limite : mes championnats à remplir, et où en sont les autres, sans rien montrer. */
export function VueRemplir({ saison: s, app }) {
  const { groupe, moi, allerA } = app
  const miens = s.joueurs.filter((id) => id === moi.id || !joueurDe(groupe, id)?.user_id)
  const [joueur, setJoueur] = useState(miens.includes(moi.id) ? moi.id : miens[0])
  const fait = (c, id) => c.pronos.find((p) => p.joueur === id)?.remplis ?? 0
  const total = s.championnats.length * CASES
  const nom = nommer(groupe, moi.id, 'Toi')
  return (
    <>
      <p>Jusqu’au <b>{quand(s.limite)}</b>, chacun remplit en secret. Ensuite, tout se révèle.</p>
      {miens.length > 1 && (
        <Question titre="Tu remplis pour">
          <Puces joueurs={miens.map((id) => joueurDe(groupe, id)).filter(Boolean)} choisis={[joueur]} libelle="Tu remplis pour" onChoix={setJoueur} />
        </Question>
      )}
      {joueur && !groupe.archive_le && (
        <div>
          {s.championnats.map((c) => (
            <button key={c.id} type="button" className="ligne ligne--haute" onClick={() => allerA('prono', { championnat: c, joueur })}>
              <span className="ligne__libelle"><b>{c.nom}</b><small className="discret">{fait(c, joueur) === CASES ? 'Tout est rempli' : `${fait(c, joueur)} cases sur ${CASES}`}</small></span>
              <span className="lien">{fait(c, joueur) ? 'Modifier' : 'Remplir'}</span>
            </button>
          ))}
        </div>
      )}
      <h2>Où en est la bande</h2>
      <div>
        {s.joueurs.map((id) => {
          const n = s.championnats.reduce((t, c) => t + fait(c, id), 0)
          return (
            <div key={id} className="ligne">
              <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, id))} />
              <span className="ligne__libelle"><b>{nom(id)}</b></span>
              <span className="fort">{n === total ? 'Prêt' : n === 0 ? 'Rien encore' : `${Math.max(1, Math.floor(100 * n / total))}\u00a0%`}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}
