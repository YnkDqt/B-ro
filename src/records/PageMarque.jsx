import { useRef, useState } from 'react'
import { phraseAnnuel, tenuAvec } from '../annee/regles.js'
import { enumerer, joueurDe, joueursActifs, nommer } from '../groupes/joueurs.js'
import { useAutresGroupes } from '../journal/useAutresGroupes.js'
import { cibleDans } from '../moi/bilan.js'
import { dateChoisie, erreurJour, jourLocal } from '../noyau/temps.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { bonusGagne } from '../objectifs/regles.js'
import { carteMarque } from '../partage/cartes.js'
import { Btn, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { styleJoueur } from '../ui/couleurs.js'
import { Puces } from '../ui/joueur.jsx'
import { cleRecord } from './catalogue.js'
import { ChoixPhoto } from './ChoixPhoto.jsx'
import { noterMarque } from './noter.js'
import { OuCaVa } from './OuCaVa.jsx'
import { recordActuel } from './regles.js'
import { SaisieValeur } from './SaisieValeur.jsx'
import { Valeur } from './Valeur.jsx'
import { afficherValeur, detailTrail, ecartEntre, estTrail, passeDevant, trailSaisi, valeurSaisie } from './valeurs.js'

/** La marque : combien, qui, quand, avec la photo, et dans quels groupes. params.record : un record du groupe, une idée ou un record maison ; params.depart : { champs, jour } déjà connus. */
export function PageMarque({ app, params }) {
  const { groupe, moi, userId, donnees, allerA, retour, recharger } = app
  const { record, depart } = params
  const oublier = useOublier()
  const [champs, setChamps] = useSaisie('champs', depart?.champs ?? {})
  const [joueurId, setJoueurId] = useSaisie('joueurId', moi.id)
  const [jour, setJour] = useSaisie('jour', depart?.jour ?? jourLocal())
  const [photo, setPhoto] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const [voulus, setVoulus] = useSaisie('voulus', [groupe.id])
  const faits = useRef(new Map()) // groupe → record : déjà notés, si l'envoi s'est arrêté en route
  const autres = useAutresGroupes(app, app.groupes.filter((g) => !g.archive_le).length > 1)
  const actuel = recordActuel(donnees.historique, record.id)
  const nom = nommer(groupe, moi.id)

  const aMoi = joueurId === moi.id
  const ailleurs = aMoi ? autres.apps.map((a) => ({ ...a, cible: cibleDans({ cle: cleRecord(record), record }, a.groupe) })).filter((a) => a.cible) : []
  const cibles = [{ groupe, moi, donnees, cible: record }, ...ailleurs]
  const basculer = (id) => { setErreur(null); setVoulus((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id])) }

  async function enregistrer() {
    const marque = estTrail(record) ? trailSaisi(champs) : { valeur: valeurSaisie(champs, record) }
    const valeur = marque?.valeur ?? null
    if (valeur === null) return setErreur(estTrail(record) ? 'Entre la distance en km, et la montée en mètres. Le temps, si tu le mets, en chiffres.' : record.unite === 'temps' ? 'Entre un temps.' : 'Entre un nombre.')
    const choisis = aMoi ? cibles.filter((c) => voulus.includes(c.groupe.id)) : cibles.slice(0, 1)
    if (!choisis.length) return setErreur('Coche au moins un groupe.')
    const msg = erreurJour(jour)
    if (msg) return setErreur(msg)
    setOccupe(true)
    setErreur(null)
    for (const c of choisis) {
      if (faits.current.has(c.groupe.id)) continue
      const r = await noterMarque({ groupeId: c.groupe.id, record: c.cible, joueurId: aMoi ? c.moi.id : joueurId, marque, quand: dateChoisie(jour), photo: photo && { fichier: photo } })
      if (r.message) { setOccupe(false); return setErreur(choisis.length > 1 ? `${c.groupe.nom} : ${r.message}` : r.message) }
      faits.current.set(c.groupe.id, r.id)
    }
    oublier()
    recharger()
    const annuel = aMoi && tenuAvec({ annuels: donnees.annuels, userId, record, valeur, jour })
    const ici = faits.current.get(groupe.id)
    const reste = choisis.filter((c) => c.groupe.id !== groupe.id).map((c) => c.groupe.nom)
    allerA('bravo', {
      ...(ici ? bilan(marque) : { titre: 'C’est noté.', texte: '' }), tenu: annuel && phraseAnnuel(annuel), joueurId,
      notes: [aMoi && 'Dans tes records ✓', reste.length > 0 && `Noté ${ici ? 'aussi ' : ''}dans ${enumerer(reste)} ✓`].filter(Boolean),
      carte: carteMarque({ perf: { ...marque, joueur_id: aMoi ? moi.id : joueurId, realise_le: `${jour}T12:00:00` }, record, groupe, estRecord: false }),
      sur: [record.nom, detailTrail(marque)].filter(Boolean).join(', '), gros: afficherValeur(valeur, { unite: record.unite }), unite: record.suffixe,
      ...(ici ? { mot: 'Voir le record', vers: 'fiche', versParams: { id: ici } } : { mot: 'Voir tes records', vers: 'moi' }),
    })
  }

  /** Ce qu'on dit du record du groupe : pris, à compléter d'une photo, ou pas encore. */
  function bilan(marque) {
    const attend = groupe.joueurs.some((j) => j.actif && j.user_id && j.user_id !== userId && j.id !== joueurId)
    const bonus = photo && jour >= jourLocal() ? bonusGagne({ objectifs: donnees.objectifs, atteints: donnees.atteints, discipline: record, joueurId, valeur: marque.valeur }) : 0
    if (actuel && !passeDevant(marque, actuel, record.sens)) {
      const ecart = ecartEntre(marque, actuel, record)
      const face = actuel.joueur_id === moi.id ? 'ta meilleure marque' : nom(actuel.joueur_id)
      return { bonus, titre: 'Pas encore le record.', texte: ecart ? `Il manque ${ecart} pour rattraper ${face}.` : 'Même marque que le record : il faut faire mieux pour le prendre.' }
    }
    if (!photo) return { titre: 'C’est noté.', texte: 'Record du groupe : ajoute une photo sur sa fiche pour le prendre.' }
    const perdant = actuel && actuel.joueur_id !== joueurId ? `${joueurDe(groupe, actuel.joueur_id)?.nom ?? 'Quelqu’un'} vient de perdre son record. ` : ''
    return { bonus, titre: actuel ? 'Record battu !' : 'Premier record posé !', texte: attend ? 'Record du groupe : en attente d’un pote.' : `${perdant}C’est officiel.` }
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
      {aMoi && <OuCaVa cibles={cibles} voulus={voulus} onBasculer={basculer} />}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={enregistrer}>{occupe ? 'Envoi…' : 'Enregistrer'}</Btn>
    </div>
  )
}
