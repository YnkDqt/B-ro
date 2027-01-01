import { useState } from 'react'
import { enumerer, joueurDe, nommer, pageJoueur } from '../groupes/joueurs.js'
import { coupe, etatOlympiade, periode, premiers } from '../olympiades/calcul.js'
import { ListeObjectifs } from '../objectifs/ListeObjectifs.jsx'
import { recordsParJoueur } from '../records/regles.js'
import { CarteTitre } from '../titres/CarteTitre.jsx'
import { Btn, Choix, PageTitle } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Courbe } from '../ui/Courbe.jsx'
import { texteDelta } from './elo.js'
import { courbesSaison, lignesElo, lignesPoints, lignesRecords, lignesSaison, phrasePlace } from './lignes.js'
import { debutSaison, dureeDe, finSaison, nomSaison } from './saison.js'
import { Notice } from './Notice.jsx'

const SAISON = 'saison'
const RECORDS = 'records'

/** Un classement en barres. Une ligne ouvre la personne, sauf si c'est une équipe (nom). */
export function Rangs({ lignes, app }) {
  const nom = nommer(app.groupe, app.moi.id, 'Toi')
  return (
    <div className="rangs">
      {lignes.map((l) => {
        const Balise = l.nom ? 'div' : 'button'
        return (
          <Balise key={l.nom ?? l.joueur_id} className="rang" style={styleJoueur(joueurDe(app.groupe, l.joueur_id))}
            {...(!l.nom && { type: 'button', onClick: () => app.allerA(...pageJoueur(l.joueur_id, app.moi.id)) })}>
            <span className="rang__couleur" style={{ width: `${l.largeur}%` }} />
            <span className="rang__texte"><span className="gros rang__numero">{l.rang}</span><b>{l.nom ?? nom(l.joueur_id)}</b><span className="gros rang__points">{l.texte}</span></span>
          </Balise>
        )
      })}
    </div>
  )
}

/** « Qui est devant ? » : la saison, chaque jeu, les records. params.jeu : jeu à ouvrir. */
export function PageClassement({ app, params }) {
  const { groupe, moi, donnees } = app
  const jeux = groupe.disciplines.filter((d) => donnees.elo.some((e) => e.discipline_id === d.id))
  const parJoueur = recordsParJoueur(donnees.historique)
  const [voulue, setVue] = useState(params.jeu ?? SAISON)
  const [notice, setNotice] = useState(false)
  const vue = voulue === RECORDS || jeux.some((j) => j.id === voulue) ? voulue : SAISON
  const nom = nommer(groupe, moi.id)
  const lignes = vue === SAISON ? lignesSaison(donnees.saison) : vue === RECORDS ? lignesRecords(parJoueur) : lignesElo(donnees.elo, vue)
  const bientot = donnees.saison.filter((s) => !s.classe)
  const courbes = vue === SAISON ? courbesSaison({ ...donnees, moiId: moi.id, debut: debutSaison(groupe.saison) }) : []
  const duree = dureeDe(groupe.saison)
  const fin = finSaison(groupe.saison)
  const annee = new Date().getFullYear()
  const laCoupe = coupe(donnees.olympiades, annee)

  return (
    <div className="page">
      <PageTitle>Qui est devant ?</PageTitle>
      <Choix libelle="Classement" valeur={vue} onChange={setVue}
        options={[{ id: SAISON, nom: duree.titre }, ...jeux.map((j) => ({ id: j.id, nom: j.nom })), ...(parJoueur.length ? [{ id: RECORDS, nom: 'Records tenus' }] : [])]} />
      <Rangs lignes={lignes} app={app} />
      {lignes.length > 0 ? <p>{vue === RECORDS ? 'Le nombre de records tenus en ce moment.' : phrasePlace(lignes, moi.id, nom)}</p>
        : <p>{bientot.length ? 'Il faut 3 matchs ou objectifs pour entrer au classement.' : 'Note un premier match et le classement démarre.'}</p>}
      {vue === SAISON && bientot.map((s) => (
        <div key={s.joueur_id} className="ligne">
          <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, s.joueur_id))} />
          <span className="ligne__libelle"><b>{nommer(groupe, moi.id, 'Toi')(s.joueur_id)}</b> <span className="discret">encore {3 - s.nb} avant d’être classé</span></span>
          <span className="gros">{texteDelta(Number(s.total))}</span>
        </div>
      ))}
      {courbes.length > 0 && <Courbe series={courbes.map((c) => ({ id: c.joueur_id, nom: nommer(groupe, moi.id, 'Toi')(c.joueur_id), joueur: joueurDe(groupe, c.joueur_id), points: c.points }))} format={(v) => texteDelta(Math.round(v))} libelle="Les points, jour après jour" />}
      {vue === SAISON && <p className="discret">{fin ? `Jusqu’au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, puis les points repartent à zéro.` : 'Les points s’additionnent, sans jamais repartir à zéro.'} Ça se change dans les Réglages.</p>}
      <div className="rangee">
        <Btn onClick={() => setNotice(true)}>Comment on compte les points ?</Btn>
        <Btn onClick={() => app.allerA('bilan')}>Le bilan de l’année</Btn>
      </div>
      {vue === SAISON && laCoupe.length > 0 && (
        <div className="pile">
          <h2>La Coupe {annee}</h2>
          <p className="discret">Les points de toutes vos olympiades de l’année, à part du classement. À égalité, le plus d’épreuves gagnées passe devant.</p>
          <Rangs lignes={lignesPoints(laCoupe)} app={app} />
        </div>
      )}
      {vue === SAISON && donnees.olympiades.length > 0 && (
        <div className="pile">
          <h2>Vos olympiades</h2>
          {donnees.olympiades.map((o) => {
            const tete = premiers(etatOlympiade(o).individuel)
            return (
              <button key={o.id} type="button" className="ligne ligne--haute" onClick={() => app.allerA('programme', { id: o.id })}>
                <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, tete[0]?.joueur))} />
                <span className="ligne__libelle"><b>{o.nom}</b><small className="discret">{periode(o)} {o.debut.slice(0, 4)}{tete.length > 0 && `, ${o.close_le ? 'gagnée par' : 'en tête :'} ${enumerer(tete.map((l) => nom(l.joueur)))}`}</small></span>
              </button>
            )
          })}
        </div>
      )}
      {vue === SAISON && donnees.pronos.length > 0 && <Btn onClick={() => app.allerA('pronos')}>Les champions des pronos foot</Btn>}
      {vue === SAISON && <ListeObjectifs app={app} />}
      {vue === SAISON && donnees.champions.length > 0 && (
        <div className="pile">
          <h2>{groupe.saison === 'annee' ? 'Les années gagnées' : 'Les saisons gagnées'}</h2>
          {donnees.champions.map((c) => (
            <div key={`${c.saison}-${c.joueur_id}`} className="ligne">
              <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, c.joueur_id))} />
              <span className="ligne__libelle"><b>{c.nom}</b> <span className="discret">{nomSaison(groupe.saison, c.saison)}</span></span>
              <span className="gros">{texteDelta(Number(c.total))}</span>
            </div>
          ))}
        </div>
      )}
      {vue === SAISON && donnees.titres.length > 0 && (
        <div className="pile">
          <h2>Champions du monde</h2>
          <p className="discret">Un titre par jeu. Pour le prendre, il faut gagner contre celui qui le tient.</p>
          <div className="mur">{donnees.titres.map((t) => <CarteTitre key={t.discipline_id} titre={t} app={app} onOuvrir={() => app.allerA('jeu', { id: t.discipline_id })} />)}</div>
        </div>
      )}
      <Notice ouvert={notice} duree={duree} onFermer={() => setNotice(false)} />
    </div>
  )
}
