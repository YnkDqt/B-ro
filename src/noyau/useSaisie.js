import { createContext, useContext, useEffect, useRef, useState } from 'react'

/** Le brouillon de la page à l'écran (voir brouillon.js), posé par pages/PageGardee.jsx. */
export const Brouillon = createContext(null)

/** Comme useState, mais la valeur survit à une app fermée tant qu'elle n'est pas enregistrée. nom : unique dans la page. */
export function useSaisie(nom, depart) {
  const brouillon = useContext(Brouillon)
  const [valeur, setValeur] = useState(() => (brouillon.a(nom) ? brouillon.lire(nom) : typeof depart === 'function' ? depart() : depart))
  const gardee = useRef(valeur)
  useEffect(() => {
    if (Object.is(gardee.current, valeur)) return
    gardee.current = valeur
    brouillon.garder(nom, valeur)
  }, [brouillon, nom, valeur])
  return [valeur, setValeur]
}

/** À appeler une fois la saisie enregistrée en base, ou jetée. */
export const useOublier = () => useContext(Brouillon).oublier
