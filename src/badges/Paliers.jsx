/** Une barre par palier, pleine s'il est atteint. */
export const Paliers = ({ niveau, sur }) => (
  <span className="badge__paliers" role="img" aria-label={`Palier ${niveau} sur ${sur}`}>{Array.from({ length: sur }, (_, i) => <span key={i} className={i < niveau ? 'badge__palier badge__palier--fait' : 'badge__palier'} />)}</span>
)
