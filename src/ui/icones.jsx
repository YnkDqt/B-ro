// Icônes au trait (maquette validée). Décoratives : aria-hidden, le libellé est porté par le bouton.
const TRACES = {
  accueil: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  records: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8',
  classement: 'M5 20v-7M12 20V4M19 20v-10',
  bande: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.5 2.6 3.5 5.5',
  ajouter: 'M12 4v16M4 12h16',
}

export function Icone({ nom, taille = 24, trait = 2.2 }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACES[nom]} />
    </svg>
  )
}
