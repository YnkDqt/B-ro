import { useEffect, useId, useMemo } from 'react'

/** Bouton « Ajouter une photo » avec aperçu. La photo est réduite et nettoyée à l'envoi. */
export function ChoixPhoto({ fichier, onChange }) {
  const id = useId()
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier])
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu) }, [apercu])

  return (
    <div className="pile">
      <input id={id} type="file" accept="image/*" className="masque" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      <label htmlFor={id} className="photo">{fichier ? 'Changer la photo' : 'Ajouter une photo'}</label>
      {apercu && <img src={apercu} alt="Aperçu de la photo" className="apercu-preuve" />}
      <span className="discret petit">Une capture de ta montre ou de ton appli suffit. Sans photo, c’est noté mais ça ne prend pas le record. Seul ton groupe la voit.</span>
    </div>
  )
}
