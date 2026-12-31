import { anneesOuvertes } from '../annee/regles.js'
import { dateCourte } from '../noyau/temps.js'
import { afficherValeur } from '../records/valeurs.js'
import { Btn, Modal } from '../ui/atomes.jsx'
import { dansLeGroupe } from './bilan.js'

/** Ma progression sur un record, la meilleure marque en haut, et la suite : faire mieux, ou voir le record du groupe. */
export function DetailPerso({ perso, app, onFermer }) {
  const { groupe, groupes, allerA } = app
  const { record, progression } = perso
  const ici = groupe.archive_le ? null : dansLeGroupe(perso, groupe)
  const annee = anneesOuvertes().at(-1)
  const gain = (p, avant) => `${record.sens === 'min' ? '−' : '+'}${afficherValeur(Math.round(Math.abs(p.valeur - avant.valeur) * 1000) / 1000, record)}`
  return (
    <Modal ouvert titre={record.nom} onFermer={onFermer}
      actions={<><Btn onClick={onFermer}>Fermer</Btn>{ici && <Btn variante="primaire" onClick={() => allerA('marque', { record: ici })}>Faire mieux</Btn>}</>}>
      <div>
        {progression.map((p, i) => (
          <div key={p.id} className="ligne">
            <span className="ligne__libelle">
              <b>{i ? gain(p, progression[i - 1]) : 'Première marque'}</b>{' '}
              <span className="discret">{[dateCourte(p.realise_le), groupes.find((g) => g.id === p.groupe_id)?.nom].filter(Boolean).join(', ')}</span>
            </span>
            <span className="gros">{afficherValeur(p.valeur, record)}</span>
          </div>
        )).reverse()}
      </div>
      {!groupe.archive_le && <Btn onClick={() => allerA('fixer', { annee, cle: perso.cle })}>En faire un objectif {annee}</Btn>}
      {ici && !ici.idee && <Btn variante="lien" onClick={() => allerA('fiche', { id: ici.id })}>Voir ce record dans {groupe.nom}</Btn>}
    </Modal>
  )
}
