import { useCallback, useEffect, useRef, useState } from 'react'
import { lirePronos } from '../noyau/base-pronos.js'

/** Une saison de pronos, telle que j'ai le droit de la voir ; relire() après chaque geste. */
export function usePronos(id) {
  const [vue, setVue] = useState({ saison: null, erreur: null })
  const tour = useRef(0)
  const relire = useCallback(() => {
    const moi = ++tour.current
    lirePronos(id).then(({ data, erreur }) => { if (moi === tour.current) setVue({ saison: data ?? null, erreur }) })
  }, [id])
  useEffect(() => { relire(); return () => { tour.current = -1 } }, [relire])
  return { ...vue, relire }
}
