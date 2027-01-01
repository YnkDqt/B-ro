import { useCallback, useEffect, useState } from 'react'
import { joueurDuCompte, nommer } from '../groupes/joueurs.js'
import { effacerFichierPreuve } from '../noyau/base-records.js'
import { chargerNotes, noterPartie, retirerNote } from '../noyau/base-tournois.js'
import { ilYA } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { ChoixPhoto } from '../records/ChoixPhoto.jsx'
import { envoyerPhoto } from '../records/envoiPreuve.js'
import { Photo } from '../records/Photo.jsx'
import { Btn, Erreur, Field } from '../ui/atomes.jsx'

/** Mots et photos laissés sur une partie, les derniers d'abord. ouverte : on peut encore en ajouter. */
export function NotesPartie({ partieId, app, ouverte = false }) {
  const { groupe, moi, userId, recharger } = app
  const [notes, setNotes] = useState([])
  const [texte, setTexte] = useState('')
  const [fichier, setFichier] = useState(null)
  const lire = useCallback(() => chargerNotes(partieId).then((r) => setNotes(r.notes)), [partieId])
  useEffect(() => { lire() }, [lire])
  const { agir, erreur, occupe } = useAction(() => { setTexte(''); setFichier(null); lire(); recharger() })
  const qui = (uid) => { const j = joueurDuCompte(groupe, uid); return j ? nommer(groupe, moi.id)(j.id) : 'un ancien membre' }

  async function ajouter() {
    const envoi = fichier ? await envoyerPhoto(groupe.id, fichier) : { chemin: null }
    if (envoi.message) return { erreur: { message: 'envoi_photo' } }
    const r = await noterPartie(partieId, texte, envoi.chemin)
    if (r.erreur && envoi.chemin) await effacerFichierPreuve(envoi.chemin)
    return r
  }
  if (!ouverte && !notes.length) return null
  return (
    <div className="pile">
      {notes.map((n) => (
        <div key={n.id} className="carte">
          {n.photo_chemin && <Photo chemin={n.photo_chemin} texte="Photo de la partie en cours" />}
          {n.texte && <p>{n.texte}</p>}
          <span className="discret petit">Laissé par {qui(n.auteur)}, {ilYA(n.cree_le)}</span>
          {n.auteur === userId && <Btn variante="lien" disabled={occupe} onClick={() => agir(retirerNote(n))}>Retirer</Btn>}
        </div>
      ))}
      {ouverte && (
        <form className="pile" onSubmit={(e) => { e.preventDefault(); agir(ajouter()) }}>
          <Field libelle="Un mot pour s’en souvenir" maxLength={280} placeholder="C’est à Karim de jouer" value={texte} onChange={(e) => setTexte(e.target.value)} />
          <ChoixPhoto fichier={fichier} onChange={setFichier} aide="Le plateau, pour tout remettre en place. Seul ton groupe la voit." />
          <Btn type="submit" disabled={occupe || (!texte.trim() && !fichier)}>{occupe ? 'Envoi…' : 'Garder'}</Btn>
        </form>
      )}
      <Erreur>{erreur}</Erreur>
    </div>
  )
}
