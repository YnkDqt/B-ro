import { useState } from 'react'
import { reintegrerMembre, remettrePote, retirerMembre, retirerPote } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Btn, ConfirmDialog, Erreur, PageTitle } from '../ui/atomes.jsx'
import { Icone } from '../ui/icones.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { AjoutRapide } from './AjoutRapide.jsx'
import { joueursActifs, pageJoueur } from './joueurs.js'
import { LienJoueur } from './LienJoueur.jsx'
import { ModaleInviter } from './ModaleInviter.jsx'

/** La bande : écrire des noms, inviter, ouvrir un pote, retirer quelqu'un d'un geste. */
export function PageBande({ app }) {
  const { groupe, moi, allerA, recharger } = app
  const [invite, setInvite] = useState(null) // { joueur } ; joueur null : lien pour tout le monde
  const [retire, setRetire] = useState(null)
  const [aConfirmer, setAConfirmer] = useState(null)
  const { agir, erreur, occupe } = useAction((r) => { setRetire(r ?? null); setAConfirmer(null); recharger() })
  const potes = joueursActifs(groupe, moi.id)
  const sansCompte = potes.some((p) => !p.user_id)
  const archive = Boolean(groupe.archive_le)
  const proprio = groupe.role === 'proprietaire'
  const createur = groupe.membres.find((m) => m.role === 'proprietaire')?.user_id
  const anciens = groupe.joueurs.filter((j) => !j.actif && (j.user_id || j.invite) && j.id !== retire?.id)
  const partiSeul = (p) => groupe.membres.find((m) => m.user_id === p.user_id)?.parti_seul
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
            <button type="button" onClick={() => allerA(...pageJoueur(p.id, moi.id))}>
              <Jeton joueur={p} grand />
              <span><b className="fort">{p.nom}</b><span className="discret petit">{statut(p)}</span></span>
            </button>
            {!p.user_id && !archive && <Btn onClick={() => setInvite({ joueur: p })}>Inviter</Btn>}
            {p.id !== moi.id && (!p.user_id || proprio) && !archive && (
              <button type="button" className="croix" aria-label={`Retirer ${p.nom}`} disabled={occupe} onClick={() => retirer(p)}><Icone nom="fermer" /></button>
            )}
          </div>
        ))}
      </div>
      {sansCompte && !archive && <p className="discret petit">« Inviter » crée un lien à son nom. En s’inscrivant, la personne retrouve tous les matchs déjà notés pour elle.</p>}
      {!archive && <Btn onClick={() => setInvite({ joueur: null })}>Envoyer un lien à tout le monde</Btn>}
      {anciens.length > 0 && !archive && (
        <>
          <h2>Anciens</h2>
          <div>
            {anciens.map((p) => (
              <div key={p.id} className="ligne">
                <LienJoueur joueur={p} app={app} />
                <span className="ligne__libelle"><b>{p.nom}</b><br /><span className="discret petit">{p.user_id ? (partiSeul(p) ? 'Parti de son plein gré : un lien suffit pour revenir' : 'Retiré du groupe') : 'Sans compte'}</span></span>
                {(!p.user_id || (proprio && !partiSeul(p))) && <Btn disabled={occupe} onClick={() => agir(p.user_id ? reintegrerMembre(groupe.id, p.user_id) : remettrePote(p.id))}>Remettre</Btn>}
              </div>
            ))}
          </div>
        </>
      )}
      {invite && <ModaleInviter groupe={groupe} joueur={invite.joueur} onFermer={() => setInvite(null)} />}
      <ConfirmDialog ouvert={Boolean(aConfirmer)} titre={`Retirer ${aConfirmer?.nom} ?`} libelleConfirmer="Retirer"
        texte="Cette personne ne verra plus rien du groupe. Ses matchs restent dans l’historique, et tu pourras la remettre."
        onConfirmer={() => { setAConfirmer(null); agir(retirerMembre(groupe.id, aConfirmer.user_id)) }} onAnnuler={() => setAConfirmer(null)} />
    </div>
  )
}
