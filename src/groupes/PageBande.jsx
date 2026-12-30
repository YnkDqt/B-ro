import { useState } from 'react'
import { remettrePote, retirerMembre, retirerPote } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, ConfirmDialog, Erreur, PageTitle } from '../ui/atomes.jsx'
import { Icone } from '../ui/icones.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { AjoutRapide } from './AjoutRapide.jsx'
import { joueursActifs } from './joueurs.js'
import { inviter } from './partage.js'

/** La bande : écrire des noms, inviter, ouvrir un pote, retirer quelqu'un d'un geste. */
export function PageBande({ app }) {
  const { groupe, moi, allerA, recharger } = app
  const [info, setInfo] = useState(null)
  const [retire, setRetire] = useState(null)
  const [aConfirmer, setAConfirmer] = useState(null)
  const { agir, erreur, occupe } = useAction((r) => { setRetire(r ?? null); setAConfirmer(null); recharger() })
  const potes = joueursActifs(groupe, moi.id)
  const sansCompte = potes.some((p) => !p.user_id)
  const archive = Boolean(groupe.archive_le)
  const proprio = groupe.role === 'proprietaire'
  const createur = groupe.membres.find((m) => m.role === 'proprietaire')?.user_id
  const statut = (p) => {
    if (p.id === moi.id) return 'C’est toi'
    if (!p.user_id) return 'Sans compte'
    return p.user_id === createur ? 'Inscrit, a créé le groupe' : 'Inscrit'
  }
  // Un pote sans compte part tout de suite (« Annuler » le remet). Un inscrit perd son accès : on confirme.
  const retirer = (p) => (p.user_id ? setAConfirmer(p) : agir(retirerPote(p.id).then((r) => ({ ...r, data: p }))))

  return (
    <div className="page">
      <PageTitle action={<Btn onClick={() => allerA('groupe')}>Mes groupes</Btn>}>{groupe.nom}</PageTitle>
      <p className="discret">{potes.length < 2 ? 'Pour l’instant, il n’y a que toi.' : `${potes.length} dans la bande.`}</p>
      {!archive && <AjoutRapide groupe={groupe} libelle="Ajoute tout le monde" onFini={recharger} aide="Un nom ou plusieurs, séparés par des virgules. Ils n’ont rien à installer." />}
      {retire && (
        <div className="annulable" role="status">
          <span><b>{retire.nom}</b> est parti de la bande.</span>
          <Btn variante="lien" disabled={occupe} onClick={() => agir(remettrePote(retire.id))}>Annuler</Btn>
        </div>
      )}
      <Erreur>{erreur}</Erreur>
      <div>
        {potes.map((p) => (
          <div key={p.id} className="ligne ligne--pote">
            <button type="button" onClick={() => (p.id === moi.id ? allerA('profil') : allerA('pote', { id: p.id }))}>
              <Jeton joueur={p} grand />
              <span><b className="fort">{p.nom}</b><span className="discret petit">{statut(p)}</span></span>
            </button>
            {!p.user_id && !archive && <Btn onClick={async () => setInfo(await inviter(groupe, p))}>Inviter</Btn>}
            {p.id !== moi.id && (!p.user_id || proprio) && !archive && (
              <button type="button" className="croix" aria-label={`Retirer ${p.nom}`} disabled={occupe} onClick={() => retirer(p)}><Icone nom="fermer" /></button>
            )}
          </div>
        ))}
      </div>
      {info?.message && <div className="pile" role="status"><p>{info.message}</p>{info.lien && <p className="lien-invitation">{info.lien}</p>}</div>}
      {sansCompte && !archive && <p className="discret petit">« Inviter » envoie un lien à son nom, valable 7 jours. En s’inscrivant, la personne retrouve tous les matchs déjà notés pour elle.</p>}
      {!archive && <Btn onClick={async () => setInfo(await inviter(groupe))}>Envoyer un lien à tout le monde</Btn>}
      <ConfirmDialog ouvert={Boolean(aConfirmer)} titre={`Retirer ${aConfirmer?.nom} ?`} libelleConfirmer="Retirer"
        texte="Cette personne ne verra plus rien du groupe. Ses matchs restent dans l’historique."
        onConfirmer={() => { setAConfirmer(null); agir(retirerMembre(groupe.id, aConfirmer.user_id)) }} onAnnuler={() => setAConfirmer(null)} />
    </div>
  )
}
