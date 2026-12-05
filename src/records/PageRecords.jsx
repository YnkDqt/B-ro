import { useState } from 'react'
import { texteDelta } from '../classements/elo.js'
import { saisonDe } from '../noyau/temps.js'
import { Btn, Card, Empty, PageTitle } from '../ui/atomes.jsx'
import { recordsParJoueur } from './regles.js'
import { afficherValeur } from './valeurs.js'
import { VoirPreuve } from './VoirPreuve.jsx'

/** Mur des records : records en cours, historique des détenteurs, records par joueur, champions de saison. */
export function PageRecords({ groupe, donnees, allerA }) {
  const { historique, champions, performances, pret } = donnees
  const [preuve, setPreuve] = useState(null)
  const disciplines = groupe.disciplines.filter((d) => d.mode === 'performance')
  const parJoueur = recordsParJoueur(historique)
  const cheminDe = (id) => performances.find((p) => p.id === id)?.preuve_chemin
  const date = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })

  if (!pret) return <p className="discret">Chargement…</p>
  return (
    <div className="pile">
      <PageTitle>Mur des records</PageTitle>
      {historique.length === 0 && (
        <Empty titre="Aucun record" texte="Un record, c’est une performance confirmée par un autre membre, avec une photo en preuve."
          action={<Btn variante="primaire" onClick={() => allerA('ajouter')}>Saisir une performance</Btn>} />
      )}
      <div className="grille-records">
        {disciplines.map((d) => {
          const lignes = historique.filter((h) => h.discipline_id === d.id)
          const actuel = lignes.find((h) => h.en_cours)
          if (!actuel) return null
          return (
            <Card key={d.id} titre={d.nom} className="carte--or">
              <div className="perf">
                <div>
                  <b>{actuel.nom}</b>
                  <div className="discret">{date(actuel.realise_le)}</div>
                </div>
                <span className="valeur-perf">{afficherValeur(actuel.valeur, d.unite)}</span>
              </div>
              {cheminDe(actuel.id) && <Btn onClick={() => setPreuve(cheminDe(actuel.id))}>Voir la preuve</Btn>}
              {lignes.length > 1 && (
                <details className="historique">
                  <summary>Détenteurs précédents ({lignes.length - 1})</summary>
                  <div className="liste-lignes">
                    {lignes.filter((h) => !h.en_cours).map((h) => (
                      <div key={h.id} className="ligne">
                        <span className="ligne__libelle">{h.nom} <span className="discret">· {date(h.realise_le)}</span></span>
                        <span className="chiffre">{afficherValeur(h.valeur, d.unite)}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Card>
          )
        })}
      </div>
      {parJoueur.length > 0 && (
        <Card titre="Records détenus">
          <div className="liste-lignes">
            {parJoueur.map((p) => (
              <div key={p.joueur_id} className="ligne">
                <span className="ligne__libelle">{p.nom}</span>
                <span className="chiffre or">{p.nb}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Card titre="Champions de saison">
        {champions.length === 0 ? (
          <p className="discret">Le premier champion sera sacré à la fin de la saison {saisonDe()}.</p>
        ) : (
          <div className="liste-lignes">
            {champions.map((c) => (
              <div key={c.saison} className="ligne">
                <span className="ligne__libelle">{saisonDe(c.saison)} · <b>{c.nom}</b></span>
                <span className="chiffre ok">{texteDelta(Number(c.total))}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <VoirPreuve chemin={preuve} onFermer={() => setPreuve(null)} />
    </div>
  )
}
