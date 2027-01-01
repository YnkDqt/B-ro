import { nommer } from '../groupes/joueurs.js'

/** Un concours en cours, ou que je prépare : on y entre d'un geste. */
export function CarteConcours({ concours: c, app }) {
  const { groupe, moi, userId, allerA } = app
  const anime = c.anime_par === userId
  const animateur = groupe.joueurs.find((j) => j.user_id === c.anime_par)
  const joue = c.camps.some((k) => k.joueurs.includes(moi.id))
  return (
    <button type="button" className="partie-carte" onClick={() => allerA('concours', { id: c.id })}>
      <span className="bande__haut"><span>{c.statut === 'prepare' ? 'Concours en préparation' : 'Concours en cours'}</span><span>{anime ? 'Tu animes' : animateur && `Par ${nommer(groupe, moi.id)(animateur.id)}`}</span></span>
      <span className="partie-carte__suite">{c.nom}</span>
      <b>{anime ? (c.statut === 'prepare' ? 'Continuer à préparer' : 'Animer') : joue && c.ecrit ? 'Répondre' : 'Suivre'}</b>
    </button>
  )
}
