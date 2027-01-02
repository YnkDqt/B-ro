import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueursAvec } from '../groupes/joueurs.js'
import { modeleDe, surUneSaison } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { enregistrerAnnee, supprimerAnnee } from '../noyau/base-palmares.js'
import { finirSaisonJeu } from '../noyau/base-saisons.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { carteAnnee } from '../partage/cartes.js'
import { OrdreArrivee } from '../resultats/OrdreArrivee.jsx'
import { rangsDeCompetition } from '../resultats/places.js'
import { Btn, Choix, ConfirmDialog, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { anneeAProposer, avantLibre } from './calcul.js'
import { ChampionSeul } from './ChampionSeul.jsx'
import { SAVOIR } from './savoir.js'

/** Une année passée d'un jeu : seulement le champion, ou tout le classement. params : { jeu, noms (années déjà là), annee (à corriger), saison (en cours, dont on note la fin) }. */
export function PageAnneePassee({ app, params }) {
  const { groupe, moi, allerA, retour, recharger } = app
  const { jeu, annee, saison } = params
  const oublier = useOublier()
  const [nom, setNom] = useSaisie('nom', annee?.nom ?? saison?.nom ?? anneeAProposer(params.noms, surUneSaison(jeu)))
  const [seul, setSeul] = useSaisie('seul', saison ? surUneSaison(jeu) : !annee || annee.places.some((p) => !p.rang) || annee.places.length < 2)
  const [places, setPlaces] = useSaisie('places', annee?.places ?? saison?.joueurs.map((joueur) => ({ joueur, rang: null })) ?? [])
  const [ordre, setOrdre] = useSaisie('ordre', annee && !seul ? annee.places.map((p) => ({ joueur: p.joueur, place: p.rang })) : [])
  const [note, setNote] = useState(null)
  const [noms, setNoms] = useSaisie('noms', params.noms)
  const [ajout, setAjout] = useState(false)
  const [effacer, setEffacer] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction((fait) => {
    const { finales, suivante } = fait ?? {} // rien après une suppression
    oublier()
    recharger()
    if (saison) {
      const carte = carteAnnee(jeu, { nom: saison.nom, places: finales }, groupe)
      allerA('bravo', { joueurId: finales.find((p) => p.rang === 1).joueur, sur: `${jeu.nom} ${saison.nom}`, gros: carte.gros, titre: 'La saison est finie.', texte: 'Le champion entre au palmarès.', carte, mot: 'Voir les champions', vers: 'jeu', versParams: { id: jeu.id, champions: true } })
      return
    }
    if (!suivante) { retour(); return }
    // Les mêmes joueurs, l'année d'avant : il ne reste qu'à toucher le champion.
    setNote(nom.trim())
    setNoms([...noms, nom.trim()])
    setNom(suivante)
    setPlaces(places.map((p) => ({ ...p, rang: null })))
    setOrdre([])
    window.scrollTo(0, 0)
  })
  const joueurs = joueursAvec(groupe, moi.id, saison?.joueurs ?? (annee?.places ?? []).map((p) => p.joueur)).filter((j) => !saison || saison.joueurs.includes(j.id))
  const changer = (poser) => (v) => { setErreur(null); setNote(null); poser(v) }
  const avant = annee || saison ? null : avantLibre(nom.trim(), noms)

  async function envoyer(finales, suivante) {
    if (saison) return { data: { finales }, erreur: (await finirSaisonJeu(saison.id, { places: finales })).erreur }
    const { id, message } = await jeuEnBase(groupe, { ...jeu, modele: modeleDe(jeu)?.cle })
    if (message) return { erreur: { message } }
    const { erreur: err } = await enregistrerAnnee(id, annee?.id ?? null, nom.trim(), finales)
    return { data: { suivante }, erreur: err }
  }
  function enregistrer(suivante = null) {
    const rangs = rangsDeCompetition(ordre)
    const finales = seul ? places : ordre.map((p, i) => ({ joueur: p.joueur, rang: rangs[i] }))
    if (nom.trim().length < 2) return setErreur('Écris l’année, comme « 24/25 » ou « 2024 ».')
    if (!finales.length) return setErreur('Choisis qui jouait.')
    if (!finales.some((p) => p.rang === 1)) return setErreur('Touche le champion.')
    agir(envoyer(finales, suivante))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{annee ? 'Corriger l’année' : saison ? 'Classement final' : 'Une année passée'}</PageTitle>
      <p className="discret">{jeu.nom}{saison && ` ${saison.nom}`}. {saison ? 'Le champion entre au palmarès, sans changer les points.' : 'C’est pour l’histoire : ça ne change pas les points.'}</p>
      {note && <p role="status"><b>{note} est noté.</b> À la suivante.</p>}
      {!saison && <Field libelle="L’année" maxLength={20} value={nom} onChange={(e) => changer(setNom)(e.target.value)} />}
      <Question titre="Qu’est-ce que vous savez ?"><Choix libelle="Ce que vous savez" options={SAVOIR} valeur={seul} onChange={changer(setSeul)} /></Question>
      {seul ? <ChampionSeul joueurs={joueurs} places={places} onChange={changer(setPlaces)} /> : <OrdreArrivee joueurs={joueurs} places={ordre} onChange={changer(setOrdre)} />}
      {!saison && <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>}
      {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      <Erreur>{erreur}</Erreur>
      {avant && <Btn disabled={occupe} onClick={() => enregistrer(avant)}>Enregistrer, puis noter {avant}</Btn>}
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={() => enregistrer()}>Enregistrer</Btn>
      {annee && <Btn variante="danger" disabled={occupe} onClick={() => setEffacer(true)}>Supprimer cette année</Btn>}
      <ConfirmDialog ouvert={effacer} titre={`Supprimer ${annee?.nom} ?`} texte="Son champion disparaît du palmarès." libelleConfirmer="Supprimer" onAnnuler={() => setEffacer(false)} onConfirmer={() => { setEffacer(false); agir(supprimerAnnee(annee.id)) }} />
    </div>
  )
}
