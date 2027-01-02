import { useState } from 'react'
import { joueurDe, joueursActifs } from '../groupes/joueurs.js'
import { tousLesJeux } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { lancerDefi, lancerDefiBande } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { ECHEANCES, echeance } from '../paris/regles.js'
import { catalogue } from '../records/catalogue.js'
import { ChoixActivite } from '../records/ChoixActivite.jsx'
import { recordEnBase } from '../records/recordEnBase.js'
import { SaisieValeur } from '../records/SaisieValeur.jsx'
import { valeurSaisie } from '../records/valeurs.js'
import { Btn, Choix, Empty, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'

const BANDE = { id: 'bande', nom: 'Toute la bande' }

/** « Je défie » : qui, à quoi (un match, ou une marque à battre), avec un gage si on veut. params.cible et params.quoi (jeu ou record) facultatifs. */
export function PageDefi({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats)
  const records = catalogue(groupe)
  const cibles = joueursActifs(groupe, moi.id).filter((j) => j.id !== moi.id)
  const oublier = useOublier()
  const [cibleId, setCibleId] = useSaisie('cibleId', params.cible ?? null)
  const [quoiId, setQuoiId] = useSaisie('quoiId', params.quoi ?? '')
  const [champs, setChamps] = useSaisie('champs', {})
  const [delai, setDelai] = useSaisie('delai', 'semaine')
  const [gage, setGage] = useSaisie('gage', '')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const quoi = [...jeux, ...records].find((x) => x.id === quoiId)
  const cible = cibleId === BANDE.id ? BANDE : joueurDe(groupe, cibleId)

  async function lancer() {
    if (!cible) return setErreur('Choisis qui tu défies.')
    if (!quoi) return setErreur('Choisis à quoi.')
    const valeur = quoi.unite ? valeurSaisie(champs, quoi) : null
    if (quoi.unite && valeur === null) return setErreur('Entre la marque à battre.')
    setOccupe(true)
    const { id: disciplineId, message } = await (quoi.unite ? recordEnBase(groupe.id, quoi) : jeuEnBase(groupe, quoi))
    const defi = { disciplineId, limite: echeance(delai).toISOString(), valeur, gage: gage.trim() }
    const { erreur: err } = message ? {} : await (cible === BANDE ? lancerDefiBande(groupe.id, defi) : lancerDefi(groupe.id, { ...defi, cibleId }))
    setOccupe(false)
    if (message || err) return setErreur(message ?? messageErreur(err))
    oublier()
    recharger()
    allerA('bravo', {
      joueurId: cible === BANDE ? moi.id : cibleId, sur: 'Défi lancé', gros: cible.nom, titre: quoi.nom,
      texte: cible === BANDE ? 'Chacun répond pour soi. Ceux qui n’ont pas de compte sont défiés tout de suite.' : cible.user_id ? `${cible.nom} doit maintenant relever le défi.` : `${cible.nom} n’a pas de compte : le défi est lancé tout de suite.`,
    })
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Je défie</PageTitle>
      {cibles.length === 0 ? (
        <Empty titre="Il te faut un adversaire." action={<Btn variante="primaire" onClick={() => allerA('bande')}>Ajouter mes potes</Btn>} />
      ) : (
        <>
          <Puces joueurs={cibles.length > 1 ? [BANDE, ...cibles] : cibles} choisis={[cibleId]} libelle="Qui ?" onChoix={(id) => { setErreur(null); setCibleId(id) }} />
          <ChoixActivite libelle="À quoi ?" jeux={jeux} records={records} valeur={quoiId} onChange={(id) => { setErreur(null); setQuoiId(id); setChamps({}) }} />
          {quoi?.unite && <Question titre="La marque à battre"><SaisieValeur record={quoi} champs={champs} onChange={(c) => { setErreur(null); setChamps(c) }} /></Question>}
          {quoi && !quoi.unite && <p className="discret">{cible === BANDE ? 'Avec chacun, votre prochain match à ce jeu décide.' : 'Votre prochain match à ce jeu décide.'}</p>}
          <Question titre="Pendant combien de temps ?"><Choix libelle="Durée" options={ECHEANCES} valeur={delai} onChange={setDelai} /></Question>
          <Field libelle="Le perdant…" maxLength={140} value={gage} placeholder="paye les croissants (facultatif)" onChange={(e) => setGage(e.target.value)} />
          <Erreur>{erreur}</Erreur>
          <Btn variante="primaire" disabled={occupe} onClick={lancer}>{occupe ? 'Envoi…' : 'Envoyer le défi'}</Btn>
        </>
      )}
    </div>
  )
}
