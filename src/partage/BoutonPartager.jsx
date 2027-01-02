import { useState } from 'react'
import { Btn } from '../ui/atomes.jsx'
import { ModalePartager } from './ModalePartager.jsx'

/** « Partager en image » et sa fenêtre. carte : voir cartes.js. */
export function BoutonPartager({ carte, variante }) {
  const [image, setImage] = useState(null) // figée au clic : elle ne se redessine pas à chaque rafraîchissement
  return (
    <>
      <Btn variante={variante} onClick={() => setImage(carte)}>Partager en image</Btn>
      {image && <ModalePartager carte={image} onFermer={() => setImage(null)} />}
    </>
  )
}
