import { useState } from 'react'
import { Btn, PageTitle } from '../ui/atomes.jsx'
import { Jeton } from '../ui/joueur.jsx'
import { AjoutRapide } from './AjoutRapide.jsx'
import { joueursActifs } from './joueurs.js'
import { inviter } from './partage.js'

/** La bande : écrire des noms, inviter, ouvrir un pote. */
export function PageBande({ app }) {
  const { groupe, groupes, moi, allerA, recharger } = app
  const [info, setInfo] = useState(null)
  const potes = joueursActifs(groupe, moi.id)
  const sansCompte = potes.some((p) => !p.user_id)

  return (
    <div className="page">
      <PageTitle>Les potes</PageTitle>
      <p className="discret">{groupe.nom}. {potes.length < 2 ? 'Pour l’instant, il n’y a que toi.' : `${potes.length} dans la bande.`}</p>
      <AjoutRapide groupe={groupe} libelle="Ajoute tout le monde" onFini={recharger} aide="Un nom ou plusieurs, séparés par des virgules. Ils n’ont rien à installer." />
      <div>
        {potes.map((p) => (
          <div key={p.id} className="ligne ligne--pote">
            <button type="button" onClick={() => (p.id === moi.id ? allerA('profil') : allerA('pote', { id: p.id }))}>
              <Jeton joueur={p} grand />
              <span><b className="fort">{p.nom}</b><span className="discret petit">{p.id === moi.id ? 'C’est toi' : p.user_id ? 'Inscrit' : 'Pas de compte, mais ça joue'}</span></span>
            </button>
            {!p.user_id && <Btn onClick={async () => setInfo(await inviter(groupe, p))}>Inviter</Btn>}
          </div>
        ))}
      </div>
      {info?.message && <div className="pile" role="status"><p>{info.message}</p>{info.lien && <p className="lien-invitation">{info.lien}</p>}</div>}
      {sansCompte && <p className="discret petit">« Inviter » envoie un lien à son nom, valable 7 jours. En s’inscrivant, la personne retrouve tous les matchs déjà notés pour elle.</p>}
      <Btn onClick={async () => setInfo(await inviter(groupe))}>Envoyer un lien à tout le monde</Btn>
      <Btn variante="lien" onClick={() => allerA('groupe')}>{groupes.length > 1 ? 'Changer de groupe et réglages' : 'Réglages du groupe'}</Btn>
    </div>
  )
}
