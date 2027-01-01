// Icônes au trait (maquette validée). Décoratives : aria-hidden, le libellé est porté par le bouton.
const TRACES = {
  accueil: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  records: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8',
  jeux: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  plus: 'M12 5v14M5 12h14',
  journal: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M9 14.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5',
  fermer: 'M6 6l12 12M18 6L6 18',
}

export function Icone({ nom, taille = 24, trait = 2.2 }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACES[nom]} />
    </svg>
  )
}
