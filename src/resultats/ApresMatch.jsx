import { nommer } from '../groupes/joueurs.js'
import { Chambrer } from '../journal/Chambrer.jsx'
import { ajouterPhoto, retirerPhoto } from '../noyau/base-ambiance.js'
import { effacerFichierPreuve } from '../noyau/base-records.js'
import { useAction } from '../noyau/useAction.js'
import { BoutonPartager } from '../partage/BoutonPartager.jsx'
import { carteClassement, carteMatch } from '../partage/cartes.js'
import { phraseEnjeu } from '../paris/enjeux.js'
import { ChoixPhoto } from '../records/ChoixPhoto.jsx'
import { envoyerPhoto } from '../records/envoiPreuve.js'
import { GarderTemps } from '../records/GarderTemps.jsx'
import { Photo } from '../records/Photo.jsx'
import { nomTitre, titreDuMatch } from '../titres/titres.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { campsDe } from './regles.js'

/** Ce qui reste d'un match : le titre gagné, l'enjeu, la photo, l'image à partager. Sur l'écran de réussite et dans le détail. parcours : celui d'une course comptée dans l'app. */
export function ApresMatch({ resultat: r, app, variante, parcours }) {
  const { groupe, moi, userId, donnees, recharger } = app
  const { agir, erreur, occupe } = useAction(recharger)
  const titre = titreDuMatch(donnees.titres, r.id)
  const enjeu = phraseEnjeu(r.enjeu, campsDe(r), nommer(groupe, moi.id))
  const saison = donnees.saisons.find((s) => s.resultat?.id === r.id)
  const carte = saison ? carteClassement({ sur: groupe.disciplines.find((d) => d.id === r.discipline_id)?.nom, titre: `Champion ${saison.nom}`, places: campsDe(r), groupe }) : carteMatch({ resultat: r, groupe, titre })

  async function envoyer(fichier) {
    const envoi = await envoyerPhoto(groupe.id, fichier)
    if (envoi.message) return { erreur: { message: 'envoi_photo' } }
    const { erreur: err } = await ajouterPhoto(r.id, envoi.chemin)
    if (err) await effacerFichierPreuve(envoi.chemin)
    return { erreur: err }
  }
  async function retirer() {
    const { erreur: err } = await effacerFichierPreuve(r.photo_chemin)
    return err ? { erreur: err } : retirerPhoto(r.id)
  }

  return (
    <div className="pile">
      {titre && <b className="fort">{nomTitre(titre)}, jusqu’à la prochaine défaite.</b>}
      <GarderTemps resultat={r} parcours={parcours} app={app} variante={variante} />
      {enjeu && <p className="fort">{enjeu}</p>}
      {r.photo_chemin && <Photo chemin={r.photo_chemin} texte="La photo de la partie" />}
      {!r.photo_chemin && !groupe.archive_le && (occupe ? <p>Envoi de la photo…</p> : <ChoixPhoto fichier={null} onChange={(f) => f && agir(envoyer(f))} aide="Pour le souvenir. Seul ton groupe la voit." />)}
      <Erreur>{erreur}</Erreur>
      <Chambrer app={app} resultat={r} variante={variante} />
      <BoutonPartager carte={carte} variante={variante} />
      {r.photo_chemin && r.photo_par === userId && <Btn variante="lien" disabled={occupe} onClick={() => agir(retirer())}>Retirer ma photo</Btn>}
    </div>
  )
}
