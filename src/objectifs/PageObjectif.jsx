import { useState } from 'react'
import { proposerObjectif } from '../noyau/base-objectifs.js'
import { messageErreur } from '../noyau/erreurs.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { catalogue } from '../records/catalogue.js'
import { ChoixActivite } from '../records/ChoixActivite.jsx'
import { recordEnBase } from '../records/recordEnBase.js'
import { SaisieValeur } from '../records/SaisieValeur.jsx'
import { valeurSaisie } from '../records/valeurs.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { phraseObjectif } from './regles.js'

const PALIERS = [10, 20, 30, 50].map((n) => ({ id: String(n), nom: String(n) }))

/** Nouvel objectif maison : un record, une marque à atteindre, des points. */
export function PageObjectif({ app, params }) {
  const { groupe, donnees, allerA, retour, recharger } = app
  const records = catalogue(groupe)
  const oublier = useOublier()
  const [recordId, setRecordId] = useSaisie('recordId', params.disciplineId ?? '')
  const [champs, setChamps] = useSaisie('champs', {})
  const [points, setPoints] = useSaisie('points', '20')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const record = records.find((r) => r.id === recordId)
  const seuil = record ? valeurSaisie(champs, record) : null
  const seul = groupe.membres.filter((m) => m.statut === 'actif').length === 1

  async function creer() {
    const n = Number(points)
    if (!record) return setErreur('Choisis un record.')
    if (seuil === null) return setErreur(record.unite === 'temps' ? 'Entre un temps.' : 'Entre un nombre.')
    if (!Number.isInteger(n) || n < 1 || n > 100) return setErreur('Entre 1 et 100 points.')
    if (donnees.objectifs.some((o) => o.discipline_id === record.id && Number(o.seuil) === seuil)) return setErreur('Cet objectif existe déjà.')
    setOccupe(true)
    const { id, message } = await recordEnBase(groupe.id, record)
    const { erreur: err } = message ? {} : await proposerObjectif(groupe.id, id, seuil, n)
    setOccupe(false)
    if (message || err) return setErreur(message ?? messageErreur(err))
    oublier()
    recharger()
    allerA('classement')
  }

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Objectif à points</PageTitle>
      <p className="discret">Celui qui le réussit, photo à l’appui, gagne les points, une seule fois avant la remise à zéro du classement.</p>
      <ChoixActivite libelle="Sur quel record ?" records={records} valeur={recordId} onChange={(id) => { setErreur(null); setRecordId(id); setChamps({}) }} />
      {record && <Question titre={record.sens === 'min' ? 'Il faut faire, au plus' : 'Il faut faire, au moins'}><SaisieValeur record={record} champs={champs} onChange={(c) => { setErreur(null); setChamps(c) }} /></Question>}
      <Question titre="Ça rapporte combien de points ?">
        <Choix libelle="Points" options={PALIERS} valeur={points} onChange={setPoints} />
        <Field libelle="Ou un autre nombre, de 1 à 100" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value.replace(/\D/g, '').slice(0, 3))} />
      </Question>
      <p className="discret">Pour comparer : une victoire à niveau égal rapporte 16 points.</p>
      {seuil !== null && points && <p className="fort">{phraseObjectif({ seuil }, record)} : +{points} points</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={creer}>{occupe ? 'Enregistrement…' : seul ? 'Ajouter l’objectif' : 'Proposer au groupe'}</Btn>
    </div>
  )
}
