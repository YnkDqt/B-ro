import { FilMots } from '../journal/FilMots.jsx'
import { ecrireMot } from '../noyau/base-annee.js'

const TOUT_PRETS = ['Allez !', 'Tu vas le faire.', 'Respect.', 'C’est mal parti.', 'On t’a connu plus motivé.', 'Je paye ma tournée si tu y arrives.']

/** Les mots laissés dans ce groupe sur un objectif ; pour celui d'un pote, de quoi en écrire un d'un geste. */
export function Mots({ objectif, app }) {
  const { groupe, userId, donnees } = app
  const mien = objectif.user_id === userId
  return (
    <FilMots app={app} mots={donnees.mots.filter((m) => m.objectif_id === objectif.id)} vise={mien} titre="Un mot pour l’aider, ou pas ?" prets={TOUT_PRETS} max={100}
      envoyer={mien ? null : (t) => ecrireMot(objectif.id, groupe.id, t)} />
  )
}
