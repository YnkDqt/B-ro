import { Empty, PageTitle } from '../ui/atomes.jsx'

const TEXTES = {
  fil: { titre: 'Fil', vide: 'Rien pour l’instant', texte: 'Les résultats, records et gages de ton groupe apparaîtront ici.' },
  classements: { titre: 'Classements', vide: 'Pas encore de classement', texte: 'Les classements Elo se remplissent dès les premiers résultats confirmés.' },
  ajouter: { titre: 'Ajouter', vide: 'Saisie bientôt disponible', texte: 'La saisie rapide d’un résultat arrive avec les disciplines.' },
  records: { titre: 'Records', vide: 'Aucun record', texte: 'Un record se pose avec une preuve, visible de ton groupe seulement.' },
  paris: { titre: 'Paris & défis', vide: 'Aucun pari ni défi', texte: 'Des gages, jamais d’argent.' },
}

/** Écrans de la V1 pas encore construits : titre + état vide. */
export function EcranVide({ page }) {
  const t = TEXTES[page]
  return (
    <>
      <PageTitle>{t.titre}</PageTitle>
      <Empty titre={t.vide} texte={t.texte} />
    </>
  )
}
