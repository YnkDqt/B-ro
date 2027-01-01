import { anneesOuvertes } from '../annee/regles.js'
import { dateCourte } from '../noyau/temps.js'
import { Valeur } from '../records/Valeur.jsx'
import { afficherValeur, detailTrail, ecartEntre } from '../records/valeurs.js'
import { Btn, Modal } from '../ui/atomes.jsx'
import { Courbe } from '../ui/Courbe.jsx'
import { dansLeGroupe } from './bilan.js'

/** La progression sur un record, la meilleure marque en haut, et la suite : faire mieux, ou voir le record du groupe. joueur : moi, ou un pote (on regarde, c'est tout). */
export function DetailPerso({ perso, app, joueur = app.moi, onFermer }) {
  const { groupe, groupes, allerA } = app
  const { record, progression, essais } = perso
  const aMoi = joueur.id === app.moi.id
  const ici = groupe.archive_le ? null : dansLeGroupe(perso, groupe)
  const annee = anneesOuvertes().at(-1)
  const gain = (p, avant) => {
    const ecart = ecartEntre(p, avant, record)
    return ecart ? `${record.sens === 'min' || Number(p.valeur) === Number(avant.valeur) ? '−' : '+'}${ecart}` : 'Temps noté'
  }
  return (
    <Modal ouvert titre={record.nom} onFermer={onFermer}
      actions={<><Btn onClick={onFermer}>Fermer</Btn>{aMoi && ici && <Btn variante="primaire" onClick={() => allerA('marque', { record: ici })}>Faire mieux</Btn>}</>}>
      {essais.length > 1 && <Courbe series={[{ id: perso.cle, nom: joueur.nom, joueur, points: essais.map((p) => ({ x: new Date(p.realise_le).getTime(), y: Number(p.valeur) })) }]} sens={record.sens} format={(v) => afficherValeur(v, record)} libelle={`Progression : ${record.nom}`} />}
      <div>
        {progression.map((p, i) => (
          <div key={p.id} className="ligne">
            <span className="ligne__libelle">
              <b>{i ? gain(p, progression[i - 1]) : 'Première marque'}</b>{' '}
              <span className="discret">{[detailTrail(p), dateCourte(p.realise_le), groupes.find((g) => g.id === p.groupe_id)?.nom, p.statut === 'conteste' && 'refusé par le groupe'].filter(Boolean).join(', ')}</span>
            </span>
            <Valeur valeur={p.valeur} record={record} />
          </div>
        )).reverse()}
      </div>
      {aMoi && !groupe.archive_le && <Btn onClick={() => allerA('fixer', { annee, cle: perso.cle })}>En faire un objectif {annee}</Btn>}
      {ici && !ici.idee && <Btn variante="lien" onClick={() => allerA('fiche', { id: ici.id })}>Voir ce record dans {groupe.nom}</Btn>}
    </Modal>
  )
}
