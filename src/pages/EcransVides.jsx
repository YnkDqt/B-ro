import { Empty, PageTitle } from '../ui/atomes.jsx'

const TEXTES = {
  records: { titre: 'Records', vide: 'Aucun record', texte: 'Un record se pose avec une preuve, visible de ton groupe seulement.' },
  paris: { titre: 'Paris & défis', vide: 'Aucun pari ni défi', texte: 'Des gages, jamais d’argent.' },
}

/** Écrans de la V1 pas encore construits (records S6, paris S8) : titre + état vide. */
export function EcranVide({ page }) {
  const t = TEXTES[page]
  return (
    <>
      <PageTitle>{t.titre}</PageTitle>
      <Empty titre={t.vide} texte={t.texte} />
    </>
  )
}
