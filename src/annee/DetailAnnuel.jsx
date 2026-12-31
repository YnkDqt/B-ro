import { useState } from 'react'
import { enumerer } from '../groupes/joueurs.js'
import { annulerAvancee, avancerAnnuel, partagerAnnuel, supprimerAnnuel } from '../noyau/base-annee.js'
import { useAction } from '../noyau/useAction.js'
import { catalogue, cleRecord } from '../records/catalogue.js'
import { lireNombre } from '../records/valeurs.js'
import { Btn, Erreur, Field, Modal } from '../ui/atomes.jsx'
import { CarteAnnuel } from './CarteAnnuel.jsx'
import { CourbeAnnuel } from './CourbeAnnuel.jsx'
import { Mots } from './Mots.jsx'
import { uneFois } from './regles.js'

/** Mon objectif : ajouter ce que j'ai fait, noter une marque, partager, abandonner. */
export function DetailAnnuel({ objectif: o, app, onFermer }) {
  const { groupe, groupes, allerA, recharger } = app
  const [quantite, setQuantite] = useState('')
  const [abandon, setAbandon] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction(() => { setQuantite(''); recharger() })
  const partage = o.groupes.includes(groupe.id)
  const ailleurs = groupes.filter((g) => g.id !== groupe.id && o.groupes.includes(g.id)).map((g) => g.nom)
  const commencee = o.annee <= new Date().getFullYear()
  const record = o.genre === 'marque' && !groupe.archive_le ? catalogue(groupe).find((r) => cleRecord(r) === cleRecord(o)) : null

  function ajouter() {
    const n = uneFois(o) ? 1 : lireNombre(quantite)
    if (n === null) return setErreur('Entre un nombre.')
    agir(avancerAnnuel(o.id, n))
  }

  return (
    <Modal ouvert titre={`Objectif ${o.annee}`} onFermer={onFermer}>
      <CarteAnnuel objectif={o} />
      <CourbeAnnuel objectif={o} joueur={app.moi} />
      {!commencee && <p className="discret">Le compteur part le 1er janvier {o.annee}.</p>}
      {commencee && o.genre === 'total' && !(uneFois(o) && o.atteint_le) && (
        <>
          {!uneFois(o) && <Field libelle={o.suffixe ? `Combien en plus ? (${o.suffixe})` : 'Combien en plus ?'} inputMode="decimal" autoComplete="off" value={quantite} maxLength={12} onChange={(e) => { setErreur(null); setQuantite(e.target.value) }} />}
          <Btn variante="primaire" disabled={occupe} onClick={ajouter}>{uneFois(o) ? 'C’est fait' : 'Ajouter'}</Btn>
        </>
      )}
      {o.genre === 'total' && Number(o.actuel) > 0 && <Btn variante="lien" disabled={occupe} onClick={() => agir(annulerAvancee(o.id))}>Annuler le dernier ajout</Btn>}
      {commencee && record && <Btn variante="primaire" onClick={() => allerA('marque', { record })}>Noter une marque</Btn>}
      <Mots objectif={o} app={app} />
      <p className="discret">
        {partage ? `${groupe.nom} voit cet objectif et ton avancement.` : `${groupe.nom} ne le voit pas.`}{ailleurs.length > 0 && ` Partagé aussi avec ${enumerer(ailleurs)}.`}
      </p>
      {(partage || !groupe.archive_le) && <Btn disabled={occupe} onClick={() => agir(partagerAnnuel(o.id, groupe.id, !partage))}>{partage ? 'Ne plus partager ici' : `Partager avec ${groupe.nom}`}</Btn>}
      <Erreur>{erreur}</Erreur>
      <div className="modale__actions">
        {abandon
          ? <><Btn onClick={() => setAbandon(false)}>Non, je continue</Btn><Btn variante="primaire" disabled={occupe} onClick={() => agir(supprimerAnnuel(o.id))}>Oui, l’effacer</Btn></>
          : <><Btn variante="danger" onClick={() => setAbandon(true)}>Abandonner</Btn><Btn onClick={onFermer}>Fermer</Btn></>}
      </div>
    </Modal>
  )
}
