import { useState } from 'react'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Choix, Erreur, PageTitle } from '../ui/atomes.jsx'
import { evenements, FILTRES, reunir } from './evenements.js'
import { Fil } from './Fil.jsx'
import { useAutresGroupes } from './useAutresGroupes.js'

const PAS = 20

/** Tout ce qui s'est passé, dans ce groupe ou dans tous les miens. params.ouvrir : { genre, id } à montrer tout de suite. */
export function PageJournal({ app, params }) {
  const { groupe, groupes, moi, donnees } = app
  const [partout, setPartout] = useState(false)
  const [filtre, setFiltre] = useState('tout')
  const [nb, setNb] = useState(PAS)
  const autres = useAutresGroupes(app, partout)
  const ici = evenements({ groupe, donnees, moiId: moi.id })
  const tous = partout ? reunir([{ groupe, liste: ici }, ...autres.apps.map((a) => ({ groupe: a.groupe, liste: evenements({ ...a, moiId: a.moi.id }), app: { ...app, ...a } }))]) : ici
  const presents = FILTRES.filter((f) => f.id === 'tout' || tous.some((e) => e.genre === f.id))
  const liste = tous.filter((e) => filtre === 'tout' || e.genre === filtre)
  return (
    <div className="page">
      <PageTitle>Le journal</PageTitle>
      {groupes.filter((g) => !g.archive_le || g.id === groupe.id).length > 1 && (
        <Choix libelle="Quels groupes" options={[{ id: false, nom: groupe.nom }, { id: true, nom: 'Tous tes groupes' }]} valeur={partout} onChange={(v) => { setPartout(v); setFiltre('tout'); setNb(PAS) }} />
      )}
      {presents.length > 2 && <Choix libelle="Filtrer" options={presents} valeur={filtre} onChange={(f) => { setFiltre(f); setNb(PAS) }} />}
      {partout && !autres.pret && <p className="discret">On va chercher les autres…</p>}
      {partout && <Erreur>{messageErreur(autres.erreur)}</Erreur>}
      <Fil liste={liste.slice(0, nb)} app={app} ouvrir={params.ouvrir} />
      {liste.length > nb && <Btn onClick={() => setNb(nb + PAS)}>Voir plus loin</Btn>}
    </div>
  )
}
