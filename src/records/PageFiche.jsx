import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { dateCourte } from '../noyau/temps.js'
import { ListeObjectifs } from '../objectifs/ListeObjectifs.jsx'
import { Btn, Empty } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { DetailPerf } from './DetailPerf.jsx'
import { recordActuel } from './regles.js'
import { ReglerRecord } from './ReglerRecord.jsx'
import { afficherValeur } from './valeurs.js'

/** Un record : qui le tient, qui l'avait avant, les autres essais, les objectifs. params.id : la discipline. */
export function PageFiche({ app, params }) {
  const { groupe, moi, donnees, allerA } = app
  const [ouverte, setOuverte] = useState(null)
  const [regler, setRegler] = useState(false)
  const record = groupe.disciplines.find((d) => d.id === params.id)
  if (!record) return <div className="page"><Empty titre="Ce record n’est plus là." action={<Btn onClick={() => allerA('records')}>Voir le mur</Btn>} /></div>

  const nom = nommer(groupe, moi.id, 'Toi')
  const actuel = recordActuel(donnees.historique, record.id)
  const avant = donnees.historique.filter((h) => h.discipline_id === record.id && !h.en_cours)
  const perfs = donnees.performances.filter((p) => p.discipline_id === record.id)
  const records = new Set(donnees.historique.map((h) => h.id))
  const essais = perfs.filter((p) => !records.has(p.id))
  const valeur = actuel && afficherValeur(actuel.valeur, record)
  const ligne = (id, joueurId, v, quand, mot) => {
    const contenu = (
      <>
        <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, joueurId))} />
        <span className="ligne__libelle"><b>{nom(joueurId)}</b> <span className="discret">{dateCourte(quand)}{mot && `, ${mot}`}</span></span>
        <span className="gros">{afficherValeur(v, record)}</span>
      </>
    )
    const perf = perfs.find((p) => p.id === id)
    return perf ? <button key={id} type="button" className="ligne" onClick={() => setOuverte(perf)}>{contenu}</button> : <div key={id} className="ligne">{contenu}</div>
  }
  const mot = (p) => (p.statut === 'conteste' ? 'à revoir' : p.statut === 'en_attente' ? 'à confirmer' : p.preuve_chemin ? null : 'sans photo')

  return (
    <>
      <div className={`fiche__tete${actuel ? '' : ' fiche__tete--libre'}`} style={actuel ? styleJoueur(joueurDe(groupe, actuel.joueur_id)) : undefined}>
        <b>{record.nom}</b>
        {actuel ? (
          <>
            <span className={`gros${valeur.length > 7 ? ' gros--long' : ''}`}>{valeur}</span>
            <span>{nom(actuel.joueur_id)}, {dateCourte(actuel.realise_le)}</span>
          </>
        ) : <h1>À prendre</h1>}
      </div>
      <div className="page">
        <Btn variante="primaire" onClick={() => allerA('marque', { record })}>{!actuel ? 'Le prendre' : actuel.joueur_id === moi.id ? 'Faire encore mieux' : 'Je l’ai battu'}</Btn>
        {actuel && perfs.some((p) => p.id === actuel.id) && <Btn onClick={() => setOuverte(perfs.find((p) => p.id === actuel.id))}>Voir la photo et les détails</Btn>}
        {avant.length > 0 && <div className="pile"><h2>Avant</h2>{avant.map((h) => ligne(h.id, h.joueur_id, h.valeur, h.realise_le))}</div>}
        {essais.length > 0 && <div className="pile"><h2>Les essais</h2>{essais.map((p) => ligne(p.id, p.joueur_id, p.valeur, p.realise_le, mot(p)))}</div>}
        <ListeObjectifs app={app} disciplineId={record.id} titre="Objectifs à points" />
        <Btn variante="lien" onClick={() => setRegler(true)}>Changer la catégorie ou retirer du mur</Btn>
      </div>
      {ouverte && <DetailPerf perf={ouverte} app={app} onFermer={() => setOuverte(null)} />}
      {regler && <ReglerRecord record={record} app={app} onFermer={() => setRegler(false)} onRetire={() => app.allerA('records')} />}
    </>
  )
}
