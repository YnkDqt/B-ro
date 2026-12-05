import { useState } from 'react'
import { ajouterDiscipline, modifierDiscipline } from '../noyau/base-groupes.js'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Card, Empty, Field, Modal, Tuile } from '../ui/atomes.jsx'

const TYPES = { temps: 'Temps (plus court gagne)', points: 'Score (plus haut gagne)' }

/** Disciplines du groupe : ajout, archivage (jamais de suppression : l'historique en dépend). */
export function CarteDisciplines({ groupe, onChange }) {
  const [ouvert, setOuvert] = useState(false)
  const [nom, setNom] = useState('')
  const [score, setScore] = useState('')
  const [type, setType] = useState('match')
  const [erreur, setErreur] = useState(null)

  async function ajouter(e) {
    e.preventDefault()
    const n = nom.trim()
    const sv = score === '' ? null : Number(score)
    if (n.length < 2 || n.length > 30) return setErreur('Nom : 2 à 30 caractères.')
    if (sv !== null && (!Number.isInteger(sv) || sv < 1 || sv > 1000)) return setErreur('Score de victoire : un nombre entier, ou vide.')
    const { erreur: err } = await ajouterDiscipline(groupe.id, n, type === 'match' ? sv : null, type === 'match' ? null : type)
    if (err) return setErreur(messageErreur(err))
    setOuvert(false); setNom(''); setScore(''); setType('match'); setErreur(null)
    onChange()
  }

  async function basculer(d) {
    const { erreur: err } = await modifierDiscipline(d.id, { archivee: !d.archivee })
    setErreur(messageErreur(err))
    if (!err) onChange()
  }

  return (
    <Card titre="Disciplines" action={<Btn onClick={() => setOuvert(true)}>Ajouter</Btn>}>
      {groupe.disciplines.length === 0 ? (
        <Empty titre="Aucune discipline" texte="Ajoute le babyfoot, le ping-pong, ce que vous voulez." />
      ) : (
        <div className="liste-lignes">
          {groupe.disciplines.map((d) => (
            <div key={d.id} className="ligne">
              <span className="ligne__libelle">
                <b className={d.archivee ? 'discret' : undefined}>{d.nom}</b>
                {d.score_victoire && <span className="discret"> · en {d.score_victoire}</span>}
                {d.unite && <span className="discret"> · {TYPES[d.unite]}</span>}
                {d.archivee && <span className="discret"> · archivée</span>}
              </span>
              <Btn onClick={() => basculer(d)}>{d.archivee ? 'Réactiver' : 'Archiver'}</Btn>
            </div>
          ))}
        </div>
      )}
      {erreur && !ouvert && <p className="ko">{erreur}</p>}
      <Modal ouvert={ouvert} titre="Nouvelle discipline" onFermer={() => { setOuvert(false); setErreur(null) }}>
        <form onSubmit={ajouter} className="pile" noValidate>
          <Field libelle="Nom" value={nom} onChange={(e) => setNom(e.target.value)} />
          <div className="choix" role="group" aria-label="Type">
            <Tuile titre="Match" actif={type === 'match'} onClick={() => setType('match')} />
            <Tuile titre={TYPES.temps} actif={type === 'temps'} onClick={() => setType('temps')} />
            <Tuile titre={TYPES.points} actif={type === 'points'} onClick={() => setType('points')} />
          </div>
          {type === 'match' ? (
            <Field libelle="Score de victoire (facultatif)" inputMode="numeric" value={score}
              aide="Score fixe du gagnant, par exemple 10 au babyfoot. Vide si ça varie."
              onChange={(e) => setScore(e.target.value.replace(/\D/g, ''))} />
          ) : (
            <p className="discret">Performance : chacun pose son {type === 'temps' ? 'temps' : 'score'}, les records se battent avec une photo en preuve.</p>
          )}
          {erreur && <p className="ko" role="alert">{erreur}</p>}
          <div className="modale__actions">
            <Btn onClick={() => { setOuvert(false); setErreur(null) }}>Annuler</Btn>
            <Btn type="submit" variante="primaire">Ajouter</Btn>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
