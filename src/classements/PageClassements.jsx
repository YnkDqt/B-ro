import { useState } from 'react'
import { saisonDe } from '../noyau/temps.js'
import { Card, Empty, PageTitle, Tuile } from '../ui/atomes.jsx'
import { lignesElo, lignesSaison } from './lignes.js'
import { Tableau } from './Tableau.jsx'

export function PageClassements({ groupe, donnees }) {
  const { elo, saison, pret } = donnees
  const avecElo = groupe.disciplines.filter((d) => elo.some((e) => e.discipline_id === d.id))
  const [vue, setVue] = useState('saison')
  const general = lignesSaison(saison, true)
  const enAttente = lignesSaison(saison, false)

  if (!pret) return <p className="discret">Chargement…</p>
  if (avecElo.length === 0) {
    return (
      <div className="pile">
        <PageTitle>Classements</PageTitle>
        <Empty titre="Pas encore de classement" texte="Les classements Elo se remplissent dès les premiers résultats confirmés." />
      </div>
    )
  }

  return (
    <div className="pile">
      <PageTitle>Classements</PageTitle>
      <div className="choix" role="group" aria-label="Classement">
        <Tuile titre="Général" actif={vue === 'saison'} onClick={() => setVue('saison')} />
        {avecElo.map((d) => <Tuile key={d.id} titre={d.nom} actif={vue === d.id} onClick={() => setVue(d.id)} />)}
      </div>
      {vue === 'saison' ? (
        <>
          <Card titre={`Saison ${saisonDe()} · somme des variations Elo`}>
            {general.length ? <Tableau lignes={general} /> : <p className="discret">Personne n’a encore 3 résultats confirmés cette saison.</p>}
          </Card>
          {enAttente.length > 0 && (
            <Card titre="Pas encore classés (moins de 3 résultats)">
              <Tableau lignes={enAttente} />
            </Card>
          )}
        </>
      ) : (
        <Card titre={`${groupe.disciplines.find((d) => d.id === vue)?.nom} · Elo`}>
          <Tableau lignes={lignesElo(elo, vue)} />
        </Card>
      )}
    </div>
  )
}
