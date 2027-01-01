import { useState } from 'react'
import { modeleDe } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { ReglesMaison } from '../jeux/ReglesMaison.jsx'
import { modifierDiscipline, retirerDiscipline } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Erreur, Field, Modal, PageTitle } from '../ui/atomes.jsx'
import { Ranges } from './Ranges.jsx'

function ModifierJeu({ jeu, onFermer, onFini, onRegles }) {
  const [nom, setNom] = useState(jeu.nom)
  const [score, setScore] = useState(String(jeu.score_victoire ?? ''))
  const { agir, erreur, setErreur, occupe } = useAction(onFini)

  function enregistrer(e) {
    e.preventDefault()
    if (nom.trim().length < 2) return setErreur('Son nom fait 2 caractères au moins.')
    // Le modèle garde les compteurs et les règles d'un jeu renommé.
    agir(modifierDiscipline(jeu.id, { nom: nom.trim(), score_victoire: Number(score) || null, modele: modeleDe(jeu)?.cle ?? null }))
  }
  return (
    <Modal ouvert titre={jeu.nom} onFermer={onFermer}>
      <form className="pile" noValidate onSubmit={enregistrer}>
        <Field libelle="Son nom" maxLength={30} value={nom} onChange={(e) => { setErreur(null); setNom(e.target.value) }} />
        <Field libelle="Score du gagnant, déjà rempli" aide="Exemple : 10 au babyfoot. Laisse vide si ça change à chaque fois." inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value.replace(/\D/g, '').slice(0, 3))} />
        <Erreur>{erreur}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe}>Enregistrer</Btn>
        </div>
      </form>
      <Btn onClick={onRegles}>{jeu.regles ? 'Changer nos règles' : 'Écrire nos règles'}</Btn>
      <Btn variante="danger" disabled={occupe} onClick={() => agir(retirerDiscipline(jeu.id))}>Retirer ce jeu</Btn>
      <p className="discret petit">Jamais joué, il disparaît. S’il a déjà servi, il est rangé et son historique reste.</p>
    </Modal>
  )
}

/** Les jeux du groupe : ajouter, renommer, écrire ses règles, retirer. */
export function ReglerJeux({ app }) {
  const { groupe, allerA, retour, recharger } = app
  const [nom, setNom] = useState('')
  const [ouvert, setOuvert] = useState(null)
  const [regles, setRegles] = useState(null)
  const { agir, erreur, occupe } = useAction(() => { setNom(''); recharger() })
  const jeux = groupe.disciplines.filter((d) => d.mode === 'match')
  const actifs = jeux.filter((d) => !d.archivee)

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Nos jeux</PageTitle>
      <p className="discret">Seulement ceux de {groupe.nom} : les jeux que vous avez joués ou ajoutés ici. « Modifier » sert à renommer un jeu, préremplir son score, écrire vos règles ou le retirer.</p>
      <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); agir(jeuEnBase(groupe, { nom, idee: true }).then(({ id, message }) => ({ data: id, erreur: message ? { message } : null }))) }}>
        <Field libelle="Ajouter un jeu" maxLength={30} value={nom} placeholder="Perudo, échecs, palet…" autoComplete="off" onChange={(e) => setNom(e.target.value)} />
        <Erreur>{erreur}</Erreur>
        <Btn type="submit" variante="primaire" disabled={occupe || nom.trim() === ''}>Ajouter</Btn>
      </form>
      <div>
        {actifs.map((j) => (
          <div key={j.id} className="ligne">
            <b className="ligne__libelle">{j.nom}</b>
            <Btn aria-label={`Modifier ${j.nom}`} onClick={() => setOuvert(j)}>Modifier</Btn>
          </div>
        ))}
        {actifs.length === 0 && <p className="discret">Aucun pour l’instant. Un jeu s’ajoute aussi tout seul la première fois que vous y jouez.</p>}
      </div>
      <Btn onClick={() => allerA('jeux')}>Voir tous les jeux et leurs règles</Btn>
      <Ranges disciplines={jeux.filter((d) => d.archivee)} onChange={recharger} />
      {ouvert && <ModifierJeu jeu={ouvert} onFermer={() => setOuvert(null)} onFini={() => { setOuvert(null); recharger() }} onRegles={() => { setRegles(ouvert); setOuvert(null) }} />}
      {regles && <ReglesMaison jeu={regles} app={app} onFermer={() => setRegles(null)} />}
    </div>
  )
}
