import { useState } from 'react'
import { chercherJeux, tousLesJeux } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { nommer } from '../groupes/joueurs.js'
import { deplacerEpreuve, enregistrerEpreuve, retirerEpreuve } from '../noyau/base-olympiades.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, Erreur, Field, Modal, Question, Tuile } from '../ui/atomes.jsx'
import { campsEpreuve, GENRES } from './calcul.js'

const NB_IDEES = 8

/** Ajouter une épreuve au programme, ou la changer, la déplacer, l'enlever. epreuve : null pour une nouvelle. */
export function ModaleEpreuve({ olympiade, epreuve, app, onFermer }) {
  const { groupe, moi, donnees, recharger } = app
  const [s, setS] = useState({ nom: epreuve?.nom ?? '', note: epreuve?.note ?? '', genre: epreuve?.genre ?? (olympiade.equipes.length ? 'equipes' : 'seul'), double: epreuve?.compte_double ?? false, animateur: epreuve?.animateur ?? null })
  const [jeu, setJeu] = useState(() => groupe.disciplines.find((d) => d.id === epreuve?.discipline_id) ?? null)
  const { agir, erreur, setErreur, occupe } = useAction(() => { onFermer(); recharger() })
  const { agir: bouger, erreur: erreurOrdre, occupe: enMouvement } = useAction(recharger)
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }
  const notee = Boolean(epreuve && campsEpreuve(epreuve))
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats)
  const idees = (s.nom.trim() ? chercherJeux(jeux, s.nom) : jeux).slice(0, NB_IDEES)
  const place = olympiade.epreuves.findIndex((e) => e.id === epreuve?.id)

  async function enregistrer() {
    const nom = s.nom.trim()
    if (nom.length < 2) return { erreur: { message: 'Écris ce qu’on fait.' } }
    const { id, message } = jeu ? await jeuEnBase(groupe, jeu) : {}
    return message ? { erreur: { message } } : enregistrerEpreuve(olympiade.id, { ...s, id: epreuve?.id ?? null, nom, disciplineId: id ?? null })
  }

  return (
    <Modal ouvert titre={epreuve ? epreuve.nom : 'Une épreuve de plus'} onFermer={onFermer}>
      <Field libelle="On fait quoi ?" maxLength={40} value={s.nom} placeholder="Jeu de piste dans la vieille ville" onChange={(e) => maj({ nom: e.target.value })} />
      {jeu ? (
        <p>Jeu : <b>{jeu.nom}</b>. Il compte aussi comme un match dans votre classement. {!notee && <Btn variante="lien" onClick={() => setJeu(null)}>Enlever le jeu</Btn>}</p>
      ) : notee ? <p className="discret">Épreuve inventée : elle ne compte que dans l’olympiade.</p> : (
        <Question titre={idees.length ? 'C’est un de ces jeux ?' : 'Une épreuve à vous'}>
          {idees.length > 0 && <div className="rangee" role="group" aria-label="Jeux">{idees.map((j) => <Tuile key={j.id} titre={j.nom} onClick={() => { setJeu(j); maj({ nom: s.nom.trim().length > j.nom.length ? s.nom : j.nom }) }} />)}</div>}
          <p className="discret">Sinon, continue : une épreuve inventée compte dans l’olympiade seulement.</p>
        </Question>
      )}
      <Question titre="On joue comment ?"><Choix libelle="Seul ou en équipes" options={GENRES.filter((g) => g.id !== 'equipes' || olympiade.equipes.length)} valeur={s.genre} onChange={(genre) => maj({ genre })} /></Question>
      <Question titre="Elle compte"><Choix libelle="Points" options={[{ id: false, nom: 'Normal' }, { id: true, nom: 'Double' }]} valeur={s.double} onChange={(double) => maj({ double })} /></Question>
      <Question titre="Quelqu’un anime sans jouer ?">
        <Choix libelle="Animateur" options={[{ id: null, nom: 'Personne' }, ...olympiade.participants.map((id) => ({ id, nom: nommer(groupe, moi.id, 'Toi')(id) }))]} valeur={s.animateur} onChange={(animateur) => maj({ animateur })} />
        {s.animateur && <p className="discret">Pour que ce soit juste, qui anime gagne sa propre moyenne des autres épreuves.</p>}
      </Question>
      <Field libelle="Une précision (facultatif)" maxLength={280} value={s.note} placeholder="Samedi 10 h, sur la plage" onChange={(e) => maj({ note: e.target.value })} />
      <Erreur>{erreur ?? erreurOrdre}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={() => agir(enregistrer())}>{epreuve ? 'Enregistrer' : 'Ajouter au programme'}</Btn>
      {epreuve && (
        <div className="duo">
          <Btn disabled={enMouvement || place < 1} onClick={() => bouger(deplacerEpreuve(epreuve.id, -1))}>Plus tôt</Btn>
          <Btn disabled={enMouvement || place === olympiade.epreuves.length - 1} onClick={() => bouger(deplacerEpreuve(epreuve.id, 1))}>Plus tard</Btn>
        </div>
      )}
      <Btn onClick={onFermer}>Retour</Btn>
      {epreuve && <Btn variante="danger" disabled={occupe} onClick={() => agir(retirerEpreuve(epreuve.id))}>Enlever du programme{epreuve.resultat && campsEpreuve(epreuve) ? ' (le match reste)' : ''}</Btn>}
    </Modal>
  )
}
