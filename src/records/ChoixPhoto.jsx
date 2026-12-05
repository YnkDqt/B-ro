import { useEffect, useId, useMemo } from 'react'

/** Bouton « Ajouter une photo » avec aperçu. La photo est réduite et nettoyée à l'envoi. */
export function ChoixPhoto({ fichier, onChange }) {
  const id = useId()
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier])
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu) }, [apercu])

  return (
    <div className="champ">
      <span className="saisie__titre">Preuve <span className="discret">(photo, vidéo non acceptée)</span></span>
      <div className="rangee">
        <label htmlFor={id} className="btn btn--secondaire">{fichier ? 'Changer de photo' : 'Ajouter une photo'}</label>
        <input id={id} type="file" accept="image/*" className="masque" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        {fichier && <button type="button" className="btn btn--secondaire" onClick={() => onChange(null)}>Retirer</button>}
      </div>
      {apercu && <img src={apercu} alt="Aperçu de la preuve" className="apercu-preuve" />}
      <span className="champ__aide">Visible par ton groupe seulement. Réduite et sans position GPS. Sans preuve, pas de record.</span>
    </div>
  )
}
