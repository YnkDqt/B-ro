import { useState } from 'react'
import { messageErreur } from './erreurs.js'

/** Un appel à la base depuis un bouton : bloque le bouton, affiche l'erreur, prévient si tout va bien. onReussi peut renvoyer un message à afficher. */
export function useAction(onReussi) {
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  async function agir(appel) {
    setOccupe(true)
    const { data, erreur: err } = await appel
    setOccupe(false)
    setErreur(err ? messageErreur(err) : onReussi(data) ?? null)
  }
  return { agir, erreur, setErreur, occupe }
}
