import { useState } from 'react'
import { phraseAnnuel, tenuAvec } from '../annee/regles.js'
import { joueurDe, joueursActifs, nommer } from '../groupes/joueurs.js'
import { effacerFichierPreuve, saisirPerformance } from '../noyau/base-records.js'
import { messageErreur } from '../noyau/erreurs.js'
import { jourLocal } from '../noyau/temps.js'
import { bonusGagne } from '../objectifs/regles.js'
import { Btn, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { ChoixPhoto } from './ChoixPhoto.jsx'
import { envoyerPhoto } from './envoiPreuve.js'
import { recordEnBase } from './recordEnBase.js'
import { recordActuel } from './regles.js'
import { SaisieValeur } from './SaisieValeur.jsx'
import { Valeur } from './Valeur.jsx'
import { afficherValeur, detailTrail, ecartEntre, estTrail, passeDevant, trailSaisi, valeurSaisie } from './valeurs.js'

/** La marque : combien, qui, quand, avec la photo. params.record : un record du groupe, une idée ou un record maison. */
export function PageMarque({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, retour, recharger } = app
  const { record } = params
  const [champs, setChamps] = useState({})
  const [joueurId, setJoueurId] = useState(moi.id)
  const [jour, setJour] = useState(jourLocal())
  const [photo, setPhoto] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const actuel = recordActuel(donnees.historique, record.id)
  const nom = nommer(groupe, moi.id)

  async function enregistrer() {
    const marque = estTrail(record) ? trailSaisi(champs) : { valeur: valeurSaisie(champs, record) }
    const valeur = marque?.valeur ?? null
    if (valeur === null) return setErreur(estTrail(record) ? 'Entre la distance en km, et la montée en mètres. Le temps, si tu le mets, en chiffres.' : record.unite === 'temps' ? 'Entre un temps.' : 'Entre un nombre.')
    if (!jour || jour > jourLocal()) return setErreur('Choisis une date passée ou aujourd’hui.')
    setOccupe(true)
    setErreur(null)
    const echec = (message) => { setOccupe(false); setErreur(message) }
    const { id: disciplineId, message } = await recordEnBase(groupe.id, record)
    if (message) return echec(message)
    let chemin = null
    if (photo) {
      const envoi = await envoyerPhoto(groupe.id, photo)
      if (envoi.message) return echec(envoi.message)
      chemin = envoi.chemin
    }
    const quand = jour === jourLocal() ? null : new Date(`${jour}T12:00:00`).toISOString()
    const { erreur: err } = await saisirPerformance(groupe.id, disciplineId, joueurId, marque, quand, chemin)
    if (err) {
      if (chemin) await effacerFichierPreuve(chemin)
      return echec(messageErreur(err))
    }
    recharger()
    const annuel = joueurId === moi.id && tenuAvec({ annuels: donnees.annuels, userId, record, valeur, jour })
    allerA('bravo', { ...bilan(marque, chemin), tenu: annuel && phraseAnnuel(annuel), joueurId, sur: [record.nom, detailTrail(marque)].filter(Boolean).join(', '), gros: afficherValeur(valeur, { unite: record.unite }), unite: record.suffixe, mot: 'Voir le record', vers: 'fiche', versParams: { id: disciplineId } })
  }

  /** Ce qu'on dit après : record pris, à compléter d'une photo, ou pas encore. */
  function bilan(marque, chemin) {
    const autres = groupe.joueurs.some((j) => j.actif && j.user_id && j.user_id !== userId && j.id !== joueurId)
    const officiel = autres ? 'Dès qu’un autre inscrit confirme, c’est officiel.' : 'C’est officiel.'
    const bonus = chemin && jour >= jourLocal() ? bonusGagne({ objectifs: donnees.objectifs, atteints: donnees.atteints, discipline: record, joueurId, valeur: marque.valeur }) : 0
    if (actuel && !passeDevant(marque, actuel, record.sens)) {
      const ecart = ecartEntre(marque, actuel, record)
      return { bonus, titre: 'Pas encore.', texte: ecart ? `Il manque ${ecart} pour rattraper ${nom(actuel.joueur_id)}.` : 'Même marque que le record : il faut faire mieux pour le prendre.' }
    }
    if (!chemin) return { titre: 'C’est noté.', texte: 'Ajoute une photo sur la fiche du record, et il est pour toi.' }
    const perdant = actuel && actuel.joueur_id !== joueurId ? `${joueurDe(groupe, actuel.joueur_id)?.nom ?? 'Quelqu’un'} vient de perdre son record. ` : ''
    return { bonus, titre: actuel ? 'Record battu !' : 'Premier record posé !', texte: perdant + officiel }
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Changer</Btn>}>{record.nom}</PageTitle>
      <div className={`a-battre${actuel ? ' a-battre--pris' : ''}`} style={actuel ? styleJoueur(joueurDe(groupe, actuel.joueur_id)) : undefined}>
        <span>{actuel ? `À battre, par ${[nom(actuel.joueur_id), detailTrail(actuel)].filter(Boolean).join(', ')}` : 'Personne ne l’a encore'}</span>
        {actuel && <Valeur valeur={actuel.valeur} record={record} />}
      </div>
      <SaisieValeur record={record} champs={champs} chrono onChange={(c) => { setErreur(null); setChamps(c) }} />
      <Question titre="Qui l’a fait ?">
        <Puces joueurs={joueursActifs(groupe, moi.id)} choisis={[joueurId]} libelle="Joueur" onChoix={setJoueurId} />
      </Question>
      <ChoixPhoto fichier={photo} onChange={setPhoto} />
      <Field libelle="C’était quand ?" type="date" max={jourLocal()} value={jour} onChange={(e) => setJour(e.target.value)} />
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={enregistrer}>{occupe ? 'Envoi…' : 'Enregistrer'}</Btn>
    </div>
  )
}
