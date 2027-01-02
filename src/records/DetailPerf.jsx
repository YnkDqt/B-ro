import { useMemo, useState } from 'react'
import { nommer } from '../groupes/joueurs.js'
import { Chambrer } from '../journal/Chambrer.jsx'
import { ajouterPreuve, annulerPerformance, confirmerPerformance, contesterPerformance, daterPerformance, effacerFichierPreuve, garderPourMoi, retirerPreuve } from '../noyau/base-records.js'
import { dateCourte } from '../noyau/temps.js'
import { useAction } from '../noyau/useAction.js'
import { carteMarque } from '../partage/cartes.js'
import { ModalePartager } from '../partage/ModalePartager.jsx'
import { FormulaireContester } from '../resultats/FormulaireContester.jsx'
import { Btn, ConfirmDialog, Erreur, Modal } from '../ui/atomes.jsx'
import { ChangerDate } from './ChangerDate.jsx'
import { ChoixPhoto } from './ChoixPhoto.jsx'
import { envoyerPhoto } from './envoiPreuve.js'
import { droitsSurPerf } from './regles.js'
import { afficherValeur, detailTrail } from './valeurs.js'
import { VoirPreuve } from './VoirPreuve.jsx'

/** Tout sur une marque : photo, statut, et ce que la personne peut en faire. */
export function DetailPerf({ perf: p, app, onFermer }) {
  const { groupe, moi, userId } = app
  const [contester, setContester] = useState(false)
  const [dater, setDater] = useState(false)
  const [effacer, setEffacer] = useState(false)
  const [voir, setVoir] = useState(false)
  const [partage, setPartage] = useState(false)
  const [photo, setPhoto] = useState(null)
  const { agir, erreur, setErreur, occupe } = useAction(() => { onFermer(); app.recharger() })
  const record = groupe.disciplines.find((d) => d.id === p.discipline_id)
  const estRecord = app.donnees.historique.some((h) => h.id === p.id && h.en_cours)
  const carte = useMemo(() => record && carteMarque({ perf: p, record, groupe, estRecord }), [p, record, groupe, estRecord])
  const droits = droitsSurPerf(p, groupe.joueurs, userId)
  const nomCompte = (uid) => nommer(groupe, moi.id)(groupe.joueurs.find((j) => j.user_id === uid)?.id)
  const statut = {
    en_attente: 'Record du groupe : en attente d’un pote.',
    conteste: p.perso ? 'Gardée pour toi : le groupe ne la voit plus.' : `Refusé${p.conteste_par ? ` par ${nomCompte(p.conteste_par)}` : ''}${p.motif ? ` : «\u00a0${p.motif}\u00a0»` : ''}.`,
    confirme: p.auto ? 'Compté tout de suite : personne d’autre n’a de compte.' : `Confirmé par ${nomCompte(p.confirme_par)}.`,
  }[p.statut]

  async function envoyer() {
    const envoi = await envoyerPhoto(groupe.id, photo)
    if (envoi.message) return { erreur: { message: 'envoi_photo' } }
    const { erreur: err } = await ajouterPreuve(p.id, envoi.chemin)
    if (err) await effacerFichierPreuve(envoi.chemin)
    return { erreur: err }
  }
  async function retirer() {
    const { erreur: err } = await effacerFichierPreuve(p.preuve_chemin)
    return err ? { erreur: err } : retirerPreuve(p.id)
  }

  if (voir) return <VoirPreuve chemin={p.preuve_chemin} onFermer={() => setVoir(false)} />
  if (partage) return <ModalePartager carte={carte} onFermer={() => setPartage(false)} />
  if (effacer) {
    return (
      <ConfirmDialog ouvert titre={`Effacer ${afficherValeur(p.valeur, record)} ?`} libelleConfirmer="Effacer"
        texte={`Cette marque disparaît du groupe et de ${p.joueur_id === moi.id ? 'tes records perso' : `l’espace de ${nommer(groupe, moi.id)(p.joueur_id)}`}.`}
        onConfirmer={() => { setEffacer(false); agir(annulerPerformance(p.id)) }} onAnnuler={() => setEffacer(false)} />
    )
  }
  return (
    <Modal ouvert titre={`${record?.nom} : ${afficherValeur(p.valeur, record)}`} onFermer={onFermer}>
      <p><b>{nommer(groupe, moi.id, 'Toi')(p.joueur_id)}</b>, {dateCourte(p.realise_le)}, noté par {nomCompte(p.saisi_par)}.</p>
      {detailTrail(p) && <p>{detailTrail(p)}</p>}
      {p.joueur_id === moi.id && <b>Dans tes records ✓</b>}
      <p className="discret">{statut}{!p.preuve_chemin && !p.perso && ' Sans photo, ça ne prend pas le record.'}</p>
      {droits.peutAjouterPreuve && !contester && !dater && <ChoixPhoto fichier={photo} onChange={(f) => { setErreur(null); setPhoto(f) }} />}
      <Erreur>{erreur}</Erreur>
      {contester ? (
        <FormulaireContester occupe={occupe} onRetour={() => setContester(false)} onEnvoyer={(motif) => agir(contesterPerformance(p.id, motif))} />
      ) : dater ? (
        <ChangerDate date={p.realise_le} occupe={occupe} onRetour={() => setDater(false)} onEnvoyer={(date) => agir(daterPerformance(p.id, date))} />
      ) : (
        <div className="pile">
          {photo && <Btn variante="primaire" disabled={occupe} onClick={() => agir(envoyer())}>{occupe ? 'Envoi…' : 'Envoyer la photo'}</Btn>}
          {p.preuve_chemin && <Btn onClick={() => setVoir(true)}>Voir la photo</Btn>}
          {droits.peutConfirmer && <Btn variante="primaire" disabled={occupe} onClick={() => agir(confirmerPerformance(p.id))}>Oui, c’est vrai</Btn>}
          {droits.peutConfirmer && <Btn onClick={() => setContester(true)}>Non, à revoir</Btn>}
          {droits.peutGarder && <Btn disabled={occupe} onClick={() => agir(garderPourMoi(p.id))}>Garder pour moi</Btn>}
          <Chambrer app={app} perf={p} />
          {carte && <Btn onClick={() => setPartage(true)}>Partager en image</Btn>}
          <Btn onClick={onFermer}>Fermer</Btn>
          {droits.peutDater && !groupe.archive_le && <Btn variante="lien" onClick={() => setDater(true)}>Changer la date</Btn>}
          {droits.peutRetirerPreuve && <Btn variante="danger" disabled={occupe} onClick={() => agir(retirer())}>Retirer ma photo</Btn>}
          {droits.peutAnnuler && <Btn variante="danger" disabled={occupe} onClick={() => setEffacer(true)}>Effacer cette marque</Btn>}
        </div>
      )}
    </Modal>
  )
}
