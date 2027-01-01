import { useCallback, useEffect, useRef, useState } from 'react'
import { lireConcours } from '../noyau/base-concours.js'

const SUIVI_MS = 2500

/** Un concours suivi en direct ; relire() après chaque geste. Une lecture plus ancienne qu'un geste est ignorée. */
export function useConcours(id) {
  const [vue, setVue] = useState({ concours: null, erreur: null })
  const tour = useRef(0)
  const relire = useCallback(() => {
    const moi = ++tour.current
    lireConcours(id).then(({ data, erreur }) => {
      if (moi !== tour.current) return
      setVue((v) => (data ? { concours: data, erreur: null } : v.concours && erreur.message !== 'concours_disparu' ? v : { concours: null, erreur }))
    })
  }, [id])
  useEffect(() => {
    const suivre = () => { if (document.visibilityState === 'visible') relire() }
    suivre()
    const t = setInterval(suivre, SUIVI_MS)
    document.addEventListener('visibilitychange', suivre)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', suivre); tour.current = -1 }
  }, [relire])
  return { ...vue, relire }
}
