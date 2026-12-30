import { useEffect, useId, useRef } from 'react'

/** variante : primaire (orange), secondaire, encre (sur une couleur), lien ou danger (texte souligné). */
export function Btn({ variante = 'secondaire', type = 'button', className = '', ...reste }) {
  return <button type={type} className={`btn btn--${variante} ${className}`.trim()} {...reste} />
}

export function Card({ titre, children, className = '' }) {
  return (
    <section className={`carte ${className}`}>
      {titre && <span className="carte__titre">{titre}</span>}
      {children}
    </section>
  )
}

export function PageTitle({ children, action }) {
  return (
    <div className="titre-page">
      <h1>{children}</h1>
      {action}
    </div>
  )
}

export function Field({ libelle, aide, erreur, geant = false, ...input }) {
  const id = useId()
  return (
    <div className={`champ${geant ? ' champ--geant' : ''}`}>
      <label htmlFor={id}>{libelle}</label>
      <input id={id} aria-invalid={erreur ? true : undefined} aria-describedby={aide || erreur ? `${id}-aide` : undefined} {...input} />
      {erreur ? (
        <span id={`${id}-aide`} className="ko" role="alert">{erreur}</span>
      ) : (
        aide && <span id={`${id}-aide`} className="champ__aide">{aide}</span>
      )}
    </div>
  )
}

export function Empty({ titre, texte, action }) {
  return (
    <div className="vide">
      <h2>{titre}</h2>
      {texte && <p className="discret">{texte}</p>}
      {action}
    </div>
  )
}

/** Choix à toucher (jeu, catégorie, durée…). */
export function Tuile({ titre, actif, ...reste }) {
  return <button type="button" className="tuile" aria-pressed={actif} {...reste}>{titre}</button>
}

/** Rangée de tuiles pour un choix unique. options : [{ id, nom }] */
export function Choix({ libelle, options, valeur, onChange }) {
  return (
    <div className="rangee" role="group" aria-label={libelle}>
      {options.map((o) => <Tuile key={o.id} titre={o.nom} actif={o.id === valeur} onClick={() => onChange(o.id)} />)}
    </div>
  )
}

/** Question d'un formulaire, avec sa réponse en dessous. */
export function Question({ titre, children }) {
  return <div className="pile"><span className="fort">{titre}</span>{children}</div>
}

export function Erreur({ children }) {
  return children ? <p className="ko" role="alert">{children}</p> : null
}

/** Fenêtre modale sur <dialog> natif : focus piégé, Échap et retour du focus gérés par le navigateur. */
export function Modal({ ouvert, titre, onFermer, actions, children }) {
  const ref = useRef(null)
  const titreId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (ouvert && !d.open) { d.showModal(); d.scrollTop = 0 }
    if (!ouvert && d.open) d.close()
  }, [ouvert])
  return (
    <dialog ref={ref} className="modale" aria-labelledby={titreId} onCancel={(e) => { e.preventDefault(); onFermer() }}
      onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      {ouvert && (
        <>
          <h2 id={titreId}>{titre}</h2>
          {children}
          {actions && <div className="modale__actions">{actions}</div>}
        </>
      )}
    </dialog>
  )
}

export function ConfirmDialog({ ouvert, titre, texte, libelleConfirmer = 'Confirmer', onConfirmer, onAnnuler }) {
  return (
    <Modal ouvert={ouvert} titre={titre} onFermer={onAnnuler}
      actions={(
        <>
          <Btn onClick={onAnnuler}>Retour</Btn>
          <Btn variante="primaire" onClick={onConfirmer}>{libelleConfirmer}</Btn>
        </>
      )}>
      {texte && <p className="discret">{texte}</p>}
    </Modal>
  )
}
