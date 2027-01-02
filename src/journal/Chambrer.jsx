import { useState } from 'react'
import { chambrer } from '../noyau/base-annee.js'
import { campsDe } from '../resultats/regles.js'
import { Btn, Modal } from '../ui/atomes.jsx'
import { phrasesMarque, phrasesMatch } from './chambrage.js'
import { FilMots } from './FilMots.jsx'

/** « Chambrer » : les mots laissés sur un match (resultat) ou une marque (perf), et le sien. */
export function Chambrer({ app, resultat, perf, variante }) {
  const { groupe, moi, donnees } = app
  const [ouvert, setOuvert] = useState(false)
  const sujet = resultat ?? perf
  const mots = donnees.mots.filter((m) => (resultat ? m.resultat_id : m.performance_id) === sujet.id)
  const seul = groupe.membres.filter((m) => m.statut === 'actif').length < 2
  if (perf?.perso || (!mots.length && (seul || groupe.archive_le))) return null
  const vise = resultat ? campsDe(resultat).some((c) => c.joueurs.includes(moi.id)) : perf.joueur_id === moi.id
  return (
    <>
      <Btn variante={variante} onClick={() => setOuvert(true)}>{mots.length ? `Chambrer (${mots.length})` : 'Chambrer'}</Btn>
      {ouvert && (
        <Modal ouvert titre="Chambrer" onFermer={() => setOuvert(false)}>
          <FilMots app={app} mots={mots} vise={vise} prets={resultat ? phrasesMatch(resultat, moi.id) : phrasesMarque(perf, moi.id)} envoyer={(t) => chambrer(resultat ? 'match' : 'marque', sujet.id, t)} />
          <p className="discret petit">Le groupe seul le lit. Les joueurs reçoivent une notification.</p>
          <Btn onClick={() => setOuvert(false)}>Fermer</Btn>
        </Modal>
      )}
    </>
  )
}
