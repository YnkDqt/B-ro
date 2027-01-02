import { useEffect, useMemo, useState } from 'react'
import { texteDelta } from '../classements/elo.js'
import { enumerer, joueurDe, majuscule, nommer } from '../groupes/joueurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { partieDuMatch } from '../noyau/base-parties.js'
import { retirerPhoto } from '../noyau/base-ambiance.js'
import { effacerFichierPreuve } from '../noyau/base-records.js'
import { annulerResultat, confirmerResultat, contesterResultat } from '../noyau/base-resultats.js'
import { ilYA } from '../noyau/temps.js'
import { Deroule } from '../parties/Deroule.jsx'
import { texteParcours } from '../parties/course.js'
import { campDe, deroule } from '../parties/deroule.js'
import { NotesPartie } from '../parties/NotesPartie.jsx'
import { nomsCamps } from '../parties/partie.js'
import { Btn, Erreur, Modal } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { ApresMatch } from './ApresMatch.jsx'
import { FormulaireContester } from './FormulaireContester.jsx'
import { motStatut, revancheDe } from './phrases.js'
import { texteRang } from './places.js'
import { campsDe, droitsSur } from './regles.js'
import { ecrireScore } from './scores.js'
import { useAction } from '../noyau/useAction.js'

/** Tout sur un match : places, points gagnés, déroulé s'il a été compté dans l'app, et ce que la personne peut en faire. */
export function DetailResultat({ resultat: r, app, onFermer }) {
  const { groupe, moi, userId, donnees, allerA } = app
  const [contester, setContester] = useState(false)
  const [lue, setLue] = useState(null)
  const partie = lue?.etat
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    let actif = true
    partieDuMatch(r.id).then((p) => { if (actif) setLue(p) })
    return () => { actif = false }
  }, [r.id])
  const suivi = useMemo(() => partie && deroule(partie), [partie])
  const { agir, erreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  const nom = nommer(groupe, moi.id)
  const droits = droitsSur(r, groupe.joueurs, userId)
  const camps = campsDe(r).sort((a, b) => a.rang - b.rang)
  const delta = (joueurId) => donnees.variations.find((v) => v.resultat_id === r.id && v.joueur_id === joueurId)?.delta
  const statut = motStatut(r, groupe, nom)
  const rejouable = !groupe.archive_le && groupe.disciplines.some((d) => d.id === r.discipline_id && !d.archivee) && camps.every((c) => c.joueurs.every((id) => joueurDe(groupe, id)?.actif))
  const jeu = groupe.disciplines.find((d) => d.id === r.discipline_id)
  const concours = donnees.concours.find((c) => c.resultat_id === r.id)
  const auteur = groupe.joueurs.find((j) => j.user_id === r.saisi_par)

  /** Ma photo part avec le match. */
  async function effacer() {
    if (r.photo_chemin && r.photo_par === userId) {
      const { erreur: err } = await effacerFichierPreuve(r.photo_chemin)
      if (err) return { erreur: err }
      await retirerPhoto(r.id)
    }
    return annulerResultat(r.id)
  }

  return (
    <Modal ouvert titre={jeu?.nom} onFermer={onFermer}>
      <p className="discret">Noté par {auteur ? nom(auteur.id) : 'un ancien membre'}, {ilYA(r.joue_le)}{statut && `, ${statut}`}.{r.motif && ` «\u00a0${r.motif}\u00a0»`}</p>
      {partie?.parcours && <p className="fort">{texteParcours(partie)}</p>}
      {camps.map((c, i) => {
        const points = delta(c.joueurs[0])
        const resume = suivi?.resumes?.[campDe(partie, c.joueurs)]
        return (
          <div key={i} className="ligne">
            <span className="trait-couleur" style={styleJoueur(joueurDe(groupe, c.joueurs[0]))} />
            <span className="ligne__libelle">
              <b>{enumerer(c.joueurs.map(nommer(groupe, moi.id, 'Toi')))}</b><br />
              <span className="discret petit">{texteRang(c.rang, camps.filter((x) => x.rang === c.rang).length > 1)}{points !== undefined && `, ${texteDelta(points)} point${Math.abs(Math.round(points)) > 1 ? 's' : ''}`}</span>
              {resume && <><br /><span className="petit">{majuscule(resume)}</span></>}
            </span>
            {c.score !== null && <span className="gros">{ecrireScore(c.score, enTemps(jeu))}</span>}
          </div>
        )
      })}
      {concours && <Btn onClick={() => allerA('concours', { id: concours.id })}>Voir les questions et les réponses</Btn>}
      {suivi?.lignes.length > 0 && <Btn aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>{ouvert ? 'Cacher le déroulé' : 'Revoir le match'}</Btn>}
      {ouvert && suivi && <Deroule titre={suivi.titre} lignes={suivi.lignes} noms={nomsCamps(partie, groupe, moi.id)} />}
      {lue && !contester && <NotesPartie partieId={lue.id} app={app} />}
      {!contester && <ApresMatch resultat={r} app={app} parcours={partie?.parcours} />}
      <Erreur>{erreur}</Erreur>
      {contester ? (
        <FormulaireContester occupe={occupe} onRetour={() => setContester(false)} onEnvoyer={(motif) => agir(contesterResultat(r.id, motif))} />
      ) : (
        <div className="pile">
          {droits.peutConfirmer && <Btn variante="primaire" disabled={occupe} onClick={() => agir(confirmerResultat(r.id))}>Oui, c’est vrai</Btn>}
          {droits.peutConfirmer && <Btn onClick={() => setContester(true)}>Non, à revoir</Btn>}
          {rejouable && <Btn onClick={() => { const v = revancheDe(r.discipline_id, camps); allerA('compter', v.page === 'compter' ? v.params : { jeu: r.discipline_id, camps: [v.params.a, v.params.b] }) }}>Revanche</Btn>}
          <Btn onClick={onFermer}>Fermer</Btn>
          {droits.peutCorriger && <Btn variante="lien" onClick={() => allerA('match', { corriger: r })}>Corriger ce match</Btn>}
          {droits.peutAnnuler && <Btn variante="danger" disabled={occupe} onClick={() => agir(effacer())}>Effacer ce match</Btn>}
        </div>
      )}
    </Modal>
  )
}
