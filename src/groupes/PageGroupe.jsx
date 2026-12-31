import { useState } from 'react'
import { archiverGroupe, quitterGroupe, refaireGroupe, renommerGroupe } from '../noyau/base-groupes.js'
import { dateCourte } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, Choix, ConfirmDialog, Erreur, Field, Modal, PageTitle, Question } from '../ui/atomes.jsx'
import { nomSuivant } from './editions.js'
import { ModaleCreerGroupe, ModaleRejoindre } from './ModalesGroupe.jsx'

/** Mêmes potes, mêmes jeux, compteurs à zéro. */
function ModaleSuite({ groupe, nbObjectifs, onFermer, onFini }) {
  const [nom, setNom] = useState(() => nomSuivant(groupe.nom))
  const [archiver, setArchiver] = useState(true)
  const [objectifs, setObjectifs] = useState(true)
  const { agir, erreur, setErreur, occupe } = useAction(onFini)
  return (
    <Modal ouvert titre="Nouvelle édition" onFermer={onFermer}>
      <p className="discret">Mêmes potes, mêmes jeux, mêmes records à prendre. Les scores repartent de zéro.</p>
      <form className="pile" noValidate onSubmit={(e) => { e.preventDefault(); if (nom.trim().length < 2) return setErreur('Écris un nom de 2 caractères au moins.'); agir(refaireGroupe(groupe.id, nom.trim(), archiver, nbObjectifs > 0 && objectifs)) }}>
        <Field libelle="Son nom" maxLength={40} value={nom} onChange={(e) => { setErreur(null); setNom(e.target.value) }} />
        <Question titre={`Et « ${groupe.nom} » ?`}>
          <Choix libelle="L’ancien groupe" options={[{ id: true, nom: 'On l’archive' }, { id: false, nom: 'On le garde aussi' }]} valeur={archiver} onChange={setArchiver} />
        </Question>
        {nbObjectifs > 0 && (
          <Question titre={nbObjectifs > 1 ? `Et vos ${nbObjectifs} objectifs à points ?` : 'Et votre objectif à points ?'}>
            <Choix libelle="Objectifs à points" options={[{ id: true, nom: 'Oui, on garde' }, { id: false, nom: 'On repart sans' }]} valeur={objectifs} onChange={setObjectifs} />
          </Question>
        )}
        <Erreur>{erreur}</Erreur>
        <div className="modale__actions">
          <Btn onClick={onFermer}>Retour</Btn>
          <Btn type="submit" variante="primaire" disabled={occupe}>C’est reparti</Btn>
        </div>
      </form>
    </Modal>
  )
}

/** Mes groupes : passer de l'un à l'autre, en créer, archiver, refaire une édition. */
export function PageGroupe({ app }) {
  const { groupe, groupes, recharger, changerGroupe, oublierGroupe, allerA, retour } = app
  const [modale, setModale] = useState(null)
  const [nom, setNom] = useState(groupe.nom)
  const fermer = () => setModale(null)
  const { agir, erreur, occupe } = useAction(() => { fermer(); recharger() })
  const { agir: changer, erreur: erreurChange } = useAction(() => allerA('accueil'))
  const proprio = groupe.role === 'proprietaire'
  const archive = Boolean(groupe.archive_le)
  const entrer = (id) => { changer(changerGroupe(id)) }
  const ligne = (g) => (
    <button key={g.id} type="button" className="reglage" aria-current={g.id === groupe.id || undefined} onClick={() => entrer(g.id)}>
      <span><b className="fort">{g.nom}</b><span className="discret">{[g.id === groupe.id && 'Tu es ici', g.archive_le && `archivé le ${dateCourte(g.archive_le)}`].filter(Boolean).join(', ') || 'Y aller'}</span></span>
    </button>
  )
  const actifs = groupes.filter((g) => !g.archive_le)
  const archives = groupes.filter((g) => g.archive_le)

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Mes groupes</PageTitle>
      <p className="discret">Chaque groupe a ses potes, ses records, son classement et son journal.</p>
      <Erreur>{!modale && (erreur ?? erreurChange)}</Erreur>
      {actifs.map(ligne)}
      <div className="rangee">
        <Btn variante="primaire" onClick={() => setModale('creer')}>Créer un groupe</Btn>
        <Btn onClick={() => setModale('rejoindre')}>J’ai un code</Btn>
      </div>
      {archives.length > 0 && <><h2>Archivés</h2>{archives.map(ligne)}</>}

      <h2>{groupe.nom}</h2>
      {proprio && (
        <div className="rangee">
          <Btn onClick={() => setModale('suite')}>Refaire une édition</Btn>
          <Btn onClick={() => setModale('renommer')}>Renommer</Btn>
          <Btn disabled={occupe} onClick={() => (archive ? agir(archiverGroupe(groupe.id, false)) : setModale('archiver'))}>{archive ? 'Sortir des archives' : 'Archiver'}</Btn>
        </div>
      )}
      {proprio
        ? <p className="discret">« Refaire une édition » crée un groupe tout neuf avec les mêmes potes : pour une nouvelle année, ou les prochaines vacances.</p>
        : <Btn variante="danger" onClick={() => setModale('quitter')}>Quitter ce groupe</Btn>}

      <ModaleCreerGroupe ouvert={modale === 'creer'} onFermer={fermer} onFini={entrer} />
      <ModaleRejoindre ouvert={modale === 'rejoindre'} onFermer={fermer} onFini={entrer} />
      {modale === 'suite' && <ModaleSuite groupe={groupe} nbObjectifs={app.donnees.objectifs.filter((o) => o.accepte_le).length} onFermer={fermer} onFini={entrer} />}
      <Modal ouvert={modale === 'renommer'} titre="Renommer le groupe" onFermer={fermer}>
        <form onSubmit={(e) => { e.preventDefault(); agir(renommerGroupe(groupe.id, nom.trim())) }} className="pile" noValidate>
          <Field libelle="Nom du groupe" maxLength={40} value={nom} onChange={(e) => setNom(e.target.value)} erreur={erreur} />
          <div className="modale__actions">
            <Btn onClick={fermer}>Retour</Btn>
            <Btn type="submit" variante="primaire" disabled={occupe}>Enregistrer</Btn>
          </div>
        </form>
      </Modal>
      <ConfirmDialog ouvert={modale === 'archiver'} titre={`Archiver « ${groupe.nom} » ?`} libelleConfirmer="Archiver"
        texte="Tout reste lisible, mais personne ne peut plus rien y ajouter. Tu pourras le remettre quand tu veux."
        onConfirmer={() => agir(archiverGroupe(groupe.id, true))} onAnnuler={fermer} />
      <ConfirmDialog ouvert={modale === 'quitter'} titre="Quitter ce groupe ?" libelleConfirmer="Quitter"
        texte="Tu ne verras plus rien du groupe. Tes matchs restent dans son historique. Pour revenir, il te faudra un lien d’invitation."
        onConfirmer={() => agir(quitterGroupe(groupe.id).then((r) => { if (!r.erreur) oublierGroupe(); return r }))} onAnnuler={fermer} />
    </div>
  )
}
