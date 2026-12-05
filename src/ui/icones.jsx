// Icônes au trait (maquette validée). Décoratives : aria-hidden, le libellé est porté par le bouton.
const TRACES = {
  fil: 'M4 6h16M4 12h16M4 18h10',
  classements: 'M5 20V11M12 20V4M19 20v-6',
  records: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8',
  paris: 'M5 21V4M5 4h13l-3 4.5 3 4.5H5',
  plus: 'M12 5v14M5 12h14',
  fermer: 'M6 6l12 12M18 6L6 18',
  bas: 'M6 9l6 6 6-6',
}

export function Icone({ nom, taille = 22 }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACES[nom]} />
    </svg>
  )
}
