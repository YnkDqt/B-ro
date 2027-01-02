import { useState } from 'react'
import { joueurDe, nommer } from '../groupes/joueurs.js'
import { monEcart } from '../moi/bilan.js'
import { useMoi } from '../moi/useMoi.js'
import { dateCourte } from '../noyau/temps.js'
import { ListeObjectifs } from '../objectifs/ListeObjectifs.jsx'
import { Btn, Empty } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Annonces } from './Annonces.jsx'
import { annoncesEnCours } from './annonces.js'
import { DetailPerf } from './DetailPerf.jsx'
import { ModaleAnnoncer } from './ModaleAnnoncer.jsx'
import { recordActuel } from './regles.js'
import { ReglerRecord } from './ReglerRecord.jsx'
import { Valeur } from './Valeur.jsx'
import { afficherValeur, detailTrail } from './valeurs.js'

/** Un record : qui le tient, qui l'avait avant, les autres essais, les objectifs. params.id : la discipline ; params.revanche : s'ouvre sur « Je vais le battre ». */
export function PageFiche({ app, params }) {
  const { groupe, moi, donnees, allerA } = app
  const [ouverte, setOuverte] = useState(null)
  const [regler, setRegler] = useState(false)
  const [annoncer, setAnnoncer] = useState(Boolean(params.revanche))
  const { persos } = useMoi(app)
  const record = groupe.disciplines.find((d) => d.id === params.id)
  if (!record) return <div className="page"><Empty titre="Ce record n’est plus là." action={<Btn onClick={() => allerA('records')}>Voir le mur</Btn>} /></div>

  const nom = nommer(groupe, moi.id, 'Toi')
  const actuel = recordActuel(donnees.historique, record.id)
  const ecart = monEcart(persos, record, actuel, moi.id)
  const avant = donnees.historique.filter((h) => h.discipline_id === record.id && !h.en_cours)
  const perfs = donnees.performances.filter((p) => p.discipline_id === record.id)
  const records = new Set(donnees.historique.map((h) => h.id))
  const essais = perfs.filter((p) => !records.has(p.id))
  const visees = annoncesEnCours(donnees.annonces, record.id)
  const peutAnnoncer = actuel && actuel.joueur_id !== moi.id && !groupe.archive_le && !visees.some((a) => a.joueur_id === moi.id)
  const long = actuel && afficherValeur(actuel.valeur, record).length > 7
  const ligne = (p, mot) => {
    const contenu = (
      <>
        <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, p.joueur_id))} />
        <span className="ligne__libelle"><b>{nom(p.joueur_id)}</b> <span className="discret">{[dateCourte(p.realise_le), detailTrail(p), mot].filter(Boolean).join(', ')}</span></span>
        <Valeur valeur={p.valeur} record={record} />
      </>
    )
    const perf = perfs.find((x) => x.id === p.id)
    return perf ? <button key={p.id} type="button" className="ligne" onClick={() => setOuverte(perf)}>{contenu}</button> : <div key={p.id} className="ligne">{contenu}</div>
  }
  const mot = (p) => (p.perso ? 'gardée pour toi' : p.statut === 'conteste' ? 'à revoir' : p.statut === 'en_attente' ? 'à confirmer' : p.preuve_chemin ? null : 'sans photo')

  return (
    <>
      <div className={`fiche__tete${actuel ? '' : ' fiche__tete--libre'}`} style={actuel ? styleJoueur(joueurDe(groupe, actuel.joueur_id)) : undefined}>
        <b>{record.nom}</b>
        {actuel ? (
          <>
            <span className={long ? 'fiche__longue' : undefined}><Valeur valeur={actuel.valeur} record={record} /></span>
            {detailTrail(actuel) && <span>{detailTrail(actuel)}</span>}
            <span>{nom(actuel.joueur_id)}, {dateCourte(actuel.realise_le)}</span>
          </>
        ) : <h1>À prendre</h1>}
      </div>
      <div className="page">
        {ecart && <p className="fort">{ecart}</p>}
        <Btn variante="primaire" onClick={() => allerA('marque', { record })}>{!actuel ? 'Le prendre' : actuel.joueur_id === moi.id ? 'Faire encore mieux' : 'Je l’ai battu'}</Btn>
        {peutAnnoncer && <Btn onClick={() => setAnnoncer(true)}>Je vais le battre</Btn>}
        {visees.length > 0 && <Annonces liste={visees} app={app} surFiche />}
        {actuel && perfs.some((p) => p.id === actuel.id) && <Btn onClick={() => setOuverte(perfs.find((p) => p.id === actuel.id))}>Voir la photo et les détails</Btn>}
        {avant.length > 0 && <div className="pile"><h2>Avant</h2>{avant.map((h) => ligne(h))}</div>}
        {essais.length > 0 && <div className="pile"><h2>Les essais</h2>{essais.map((p) => ligne(p, mot(p)))}</div>}
        <ListeObjectifs app={app} disciplineId={record.id} titre="Objectifs à points" />
        <Btn variante="lien" onClick={() => setRegler(true)}>Changer la catégorie ou retirer du mur</Btn>
      </div>
      {ouverte && <DetailPerf perf={ouverte} app={app} onFermer={() => setOuverte(null)} />}
      {annoncer && peutAnnoncer && <ModaleAnnoncer record={record} actuel={actuel} app={app} onFermer={() => setAnnoncer(false)} />}
      {regler && <ReglerRecord record={record} app={app} onFermer={() => setRegler(false)} onRetire={() => app.allerA('records')} />}
    </>
  )
}
