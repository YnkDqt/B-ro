import { useState } from 'react'
import { Btn } from '../ui/atomes.jsx'
import { ReglerVoix } from './ReglerVoix.jsx'

/** Le bouton « Voix » d'une partie. voix : useVoix(). */
export function BoutonVoix({ voix }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <Btn onClick={() => setOuvert(true)}>Voix</Btn>
      <ReglerVoix voix={voix} ouvert={ouvert} onFermer={() => setOuvert(false)} />
    </>
  )
}
