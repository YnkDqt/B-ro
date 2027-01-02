import { useEffect, useState } from 'react'
import { nomSaison } from '../classements/saison.js'
import { enumerer, joueurDe, nommer } from '../groupes/joueurs.js'
import { LienJoueur } from '../groupes/LienJoueur.jsx'
import { chargerMatchsAnnee } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { coupe, premiers } from '../olympiades/calcul.js'
import { vainqueurs as vainqueursPronos } from '../pronos/calcul.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { carteBilan } from '../partage/cartes.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, Choix, Erreur, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Duel } from '../ui/joueur.jsx'
import { anneeDuBilan, bilanAnnee } from './regles.js'

/** L'année du groupe, prix à l'appui. params.annee facultatif. */
export function PageBilan({ app, params }) {
  const { groupe, moi, donnees, retour } = app
  const [annee, setAnnee] = useState(params.annee ?? anneeDuBilan() ?? new Date().getFullYear())
  const [lu, setLu] = useState(null)
  useEffect(() => {
    let actif = true
    chargerMatchsAnnee(groupe.id, annee).then((r) => { if (actif) setLu({ ...r, annee }) })
    return () => { actif = false }
  }, [groupe.id, annee])
  const premiere = Math.min(...groupe.membres.map((m) => new Date(m.rejoint_le).getFullYear()), ...donnees.historique.map((h) => new Date(h.realise_le).getFullYear()))
  const annees = Array.from({ length: new Date().getFullYear() - premiere + 1 }, (_, i) => premiere + i)
  const nom = nommer(groupe, moi.id, 'Toi')
  const pret = lu?.annee === annee && !lu.erreur
  const b = pret && bilanAnnee({ ...donnees, resultats: lu.matchs, groupeId: groupe.id, annee })
  const s = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`
  const vainqueurs = premiers(coupe(donnees.olympiades, annee))
  const prix = b ? [
    ...b.champions.map((c) => [groupe.saison === 'annee' ? `Le classement ${annee}` : `Saison ${nomSaison(groupe.saison, c.saison)}`, [c.joueur_id], 'En tête à la fin']),
    vainqueurs.length > 0 && ['La Coupe des olympiades', vainqueurs.map((l) => l.joueur), s(vainqueurs[0].points, 'point')],
    ...donnees.pronos.filter((p) => p.limite && p.fini_le && new Date(p.fini_le).getFullYear() === annee && vainqueursPronos(p).length).map((p) => ['Les pronos foot', vainqueursPronos(p), p.nom]),
    b.vainqueur && ['Le plus de victoires', b.vainqueur.ids, s(b.vainqueur.nb, 'victoire')],
    b.serie && ['La plus belle série', b.serie.ids, `${b.serie.nb} victoires d’affilée`],
    b.regulier && ['Le meilleur ratio', b.regulier.ids, `${b.regulier.nb}\u00a0% de victoires, 5 matchs au moins`],
    b.assidu && ['Toujours partant', b.assidu.ids, s(b.assidu.nb, 'match')],
    b.roi && ['Le plus de records', b.roi.ids, s(b.roi.nb, 'record')],
  ].filter(Boolean) : []
  const discipline = (id) => groupe.disciplines.find((d) => d.id === id)
  const jeu = b?.jeu && discipline(b.jeu.ids[0])?.nom
  const palmares = (cle, titre, ids, texte, ...vers) => (
    <button key={cle} type="button" className="ligne ligne--haute" onClick={() => app.allerA(...vers)}>
      <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, ids[0]))} />
      <span className="ligne__libelle"><b>{titre}</b><small className="discret">{enumerer(ids.map(nom))}</small></span>
      <span className="fort">{texte}</span>
    </button>
  )

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{groupe.nom} en {annee}</PageTitle>
      {annees.length > 1 && <Choix libelle="Année" options={annees.map((a) => ({ id: a, nom: String(a) }))} valeur={annee} onChange={(a) => setAnnee(a)} />}
      <Erreur>{messageErreur(lu?.erreur)}</Erreur>
      {!pret && !lu?.erreur && <p className="discret">On refait les comptes…</p>}
      {b && b.matchs + b.records + b.objectifs.nb === 0 && <p className="discret">Rien de noté cette année-là. Vous étiez où ?</p>}
      {b && b.matchs + b.records + b.objectifs.nb > 0 && (
        <>
          <div className="chiffres">
            <div className="chiffre"><span className="gros">{b.matchs}</span><span>{b.matchs > 1 ? 'matchs' : 'match'}</span></div>
            <div className="chiffre"><span className="gros">{b.records}</span><span>{b.records > 1 ? 'records pris' : 'record pris'}</span></div>
            <div className="chiffre"><span className="gros">{b.objectifs.tenus}/{b.objectifs.nb}</span><span>objectifs tenus</span></div>
          </div>
          {jeu && <p className="fort">Le jeu de l’année : {jeu}, {s(b.jeu.nb, 'match')}.{b.jour.nb > 1 && ` Le plus gros jour : le ${new Date(b.jour.ids[0]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, ${b.jour.nb} matchs.`}</p>}
          <div className="prix">
            {prix.map(([titre, ids, texte]) => (
              <div key={titre} className="ligne ligne--haute">
                <span className="rangee">{ids.slice(0, 3).map((id) => <LienJoueur key={id} joueur={joueurDe(groupe, id)} app={app} />)}</span>
                <span className="ligne__libelle"><span className="discret">{titre}</span><br /><b>{enumerer(ids.map(nom))}</b><small className="discret">{texte}</small></span>
              </div>
            ))}
          </div>
          {prix.length > 0 && <BoutonPartager carte={carteBilan({ groupe, annee, prix })} />}
          {b.parJeu.length > 0 && <div><h2>Qui a gagné quoi</h2>{b.parJeu.map((j) => palmares(j.discipline_id, discipline(j.discipline_id)?.nom, j.premier.ids, s(j.premier.nb, 'victoire'), 'jeu', { id: j.discipline_id }))}</div>}
          {b.tenus.length > 0 && <div><h2>Qui a quel record</h2>{b.tenus.map((h) => palmares(h.id, discipline(h.discipline_id)?.nom, [h.joueur_id], afficherValeur(h.valeur, discipline(h.discipline_id)), 'fiche', { id: h.discipline_id }))}</div>}
          {b.duel && (
            <>
              <h2>Le duel de l’année</h2>
              <Duel a={joueurDe(groupe, b.duel.a)} b={joueurDe(groupe, b.duel.b)} nomA={nom(b.duel.a)} nomB={nom(b.duel.b)} scoreA={b.duel.gagnesA} scoreB={b.duel.gagnesB} />
              <p className="discret">{b.duel.nb} matchs l’un contre l’autre.</p>
            </>
          )}
        </>
      )}
    </div>
  )
}
