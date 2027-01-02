/** Une barre par niveau, pleine s'il est atteint. rang : « Or », ou null. */
export const Paliers = ({ niveau, sur, rang }) => (
  <span className="badge__paliers" role="img" aria-label={rang ? `Niveau ${rang}` : 'Pas encore gagné'}>{Array.from({ length: sur }, (_, i) => <span key={i} className={i < niveau ? 'badge__palier badge__palier--fait' : 'badge__palier'} />)}</span>
)
