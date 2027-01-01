import { useEffect, useState } from 'react'
import { Btn, Choix, Erreur, Modal } from '../ui/atomes.jsx'
import { dessinerCarte } from './dessin.js'
import { PARTAGE } from './tactile.js'

const NOM = 'b-ro.jpg'

/** L'image d'un match ou d'une marque, à envoyer où l'on veut. Rien ne part tant que la personne ne l'a pas envoyée. carte : voir cartes.js. */
export function ModalePartager({ carte, onFermer }) {
  const [avecPhoto, setAvecPhoto] = useState(false)
  const [image, setImage] = useState(null)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    let url
    let actif = true
    dessinerCarte(carte, avecPhoto).then((blob) => {
      if (!actif) return
      url = URL.createObjectURL(blob)
      setImage({ blob, url })
    }, () => { if (actif) setErreur(avecPhoto ? 'La photo ne se charge pas. Réessaie, ou partage sans elle.' : 'L’image n’a pas pu être faite. Réessaie.') })
    return () => { actif = false; if (url) URL.revokeObjectURL(url) }
  }, [carte, avecPhoto])

  async function partager() {
    try {
      await navigator.share({ files: [new File([image.blob], NOM, { type: 'image/jpeg' })] })
    } catch (e) {
      if (e.name !== 'AbortError') setErreur('Le partage n’a pas marché. Enregistre l’image, puis envoie-la.')
    }
  }
  return (
    <Modal ouvert titre="L’image à partager" onFermer={onFermer}>
      {image ? <img src={image.url} alt={`${carte.sur} : ${carte.gros}, ${carte.titre}`} className="partage__image" /> : !erreur && <p className="discret">On la prépare…</p>}
      {carte.photo && <Choix libelle="Photo" options={[{ id: false, nom: 'Sans la photo' }, { id: true, nom: 'Avec la photo' }]} valeur={avecPhoto} onChange={(v) => { setErreur(null); setAvecPhoto(v) }} />}
      <Erreur>{erreur}</Erreur>
      {image && PARTAGE && <Btn variante="primaire" onClick={partager}>Envoyer (WhatsApp…)</Btn>}
      {image && <a className={`btn btn--${PARTAGE ? 'secondaire' : 'primaire'}`} href={image.url} download={NOM}>Enregistrer l’image</a>}
      <Btn onClick={onFermer}>Fermer</Btn>
    </Modal>
  )
}
