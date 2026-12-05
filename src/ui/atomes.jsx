import { useEffect, useId, useRef } from 'react'

export function Btn({ variante = 'secondaire', plein = false, type = 'button', className = '', ...reste }) {
  const classes = ['btn', `btn--${variante}`, plein && 'btn--plein', className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...reste} />
}

export function Card({ titre, action, children, className = '', ...reste }) {
  return (
    <section className={`carte ${className}`} {...reste}>
      {(titre || action) && (
        <div className="titre-page">
          {titre && <span className="carte__titre">{titre}</span>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function KPI({ valeur, libelle }) {
  return (
    <div className="kpi">
      <span className="kpi__valeur">{valeur}</span>
      <span className="kpi__libelle">{libelle}</span>
    </div>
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

export function Field({ libelle, aide, erreur, ...input }) {
  const id = useId()
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      <input id={id} aria-invalid={erreur ? true : undefined} aria-describedby={aide || erreur ? `${id}-aide` : undefined} {...input} />
      {erreur ? (
        <span id={`${id}-aide`} className="champ__erreur" role="alert">{erreur}</span>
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
      {texte && <p>{texte}</p>}
      {action}
    </div>
  )
}

export function Tuile({ titre, detail, actif, ...reste }) {
  return (
    <button type="button" className="tuile" aria-pressed={actif} {...reste}>
      <span>{titre}</span>
      {detail && <span className="discret">{detail}</span>}
    </button>
  )
}

/** Fenêtre modale sur <dialog> natif : focus piégé, Échap et retour du focus gérés par le navigateur. */
export function Modal({ ouvert, titre, onFermer, actions, children }) {
  const ref = useRef(null)
  const titreId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (ouvert && !d.open) d.showModal()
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

export function ConfirmDialog({ ouvert, titre, texte, libelleConfirmer = 'Confirmer', danger = false, onConfirmer, onAnnuler }) {
  return (
    <Modal ouvert={ouvert} titre={titre} onFermer={onAnnuler}
      actions={(
        <>
          <Btn onClick={onAnnuler}>Annuler</Btn>
          <Btn variante={danger ? 'danger' : 'primaire'} onClick={onConfirmer}>{libelleConfirmer}</Btn>
        </>
      )}>
      {texte && <p className="discret">{texte}</p>}
    </Modal>
  )
}
