import { useMemo, useState } from 'react'
import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Choix, Erreur, Field, PageTitle } from '../ui/atomes.jsx'
import { correspond, evenements, FILTRES, reunir } from './evenements.js'
import { Fil } from './Fil.jsx'
import { useAutresGroupes } from './useAutresGroupes.js'
import { useToutLeJournal } from './useToutLeJournal.js'

const PAS = 20

/** Tout ce qui s'est passé, dans ce groupe ou dans tous les miens, avec une recherche par jeu ou par pote. params.ouvrir : { genre, id } à montrer tout de suite. */
export function PageJournal({ app, params }) {
  const { groupe, groupes, moi } = app
  const [partout, setPartout] = useState(false)
  const [filtre, setFiltre] = useState('tout')
  const [nb, setNb] = useState(PAS)
  const [texte, setTexte] = useState('')
  const [loin, setLoin] = useState(false)
  const tout = useToutLeJournal(app, loin || texte.trim() !== '')
  const donnees = tout.donnees
  const autres = useAutresGroupes(app, partout)
  const ici = useMemo(() => evenements({ groupe, donnees, moiId: moi.id }), [groupe, donnees, moi.id])
  const tous = partout ? reunir([{ groupe, liste: ici }, ...autres.apps.map((a) => ({ groupe: a.groupe, liste: evenements({ ...a, moiId: a.moi.id }), app: { ...app, ...a } }))]) : ici
  const presents = FILTRES.filter((f) => f.id === 'tout' || tous.some((e) => e.genre === f.id))
  const liste = tous.filter((e) => (filtre === 'tout' || e.genre === filtre) && correspond(e, texte))
  return (
    <div className="page">
      <PageTitle>Le journal</PageTitle>
      <Field libelle="Cherche une partie ou un record" type="search" maxLength={40} value={texte} placeholder="Monopoly, Léo…" autoComplete="off" onChange={(e) => { setTexte(e.target.value); setNb(PAS) }} />
      {groupes.filter((g) => !g.archive_le || g.id === groupe.id).length > 1 && (
        <Choix libelle="Quels groupes" options={[{ id: false, nom: groupe.nom }, { id: true, nom: 'Tous tes groupes' }]} valeur={partout} onChange={(v) => { setPartout(v); setFiltre('tout'); setNb(PAS) }} />
      )}
      {presents.length > 2 && <Choix libelle="Filtrer" options={presents} valeur={filtre} onChange={(f) => { setFiltre(f); setNb(PAS) }} />}
      {partout && !autres.pret && <p className="discret">On va chercher les autres…</p>}
      {partout && <Erreur>{messageErreur(autres.erreur)}</Erreur>}
      {tout.lecture && <p className="discret">On remonte plus loin…</p>}
      <Erreur>{messageErreur(tout.erreur)}</Erreur>
      {!tout.lecture && liste.length === 0 && <p className="discret">Rien trouvé. Essaie un nom de jeu ou un prénom.</p>}
      <Fil liste={liste.slice(0, nb)} app={{ ...app, donnees }} ouvrir={params.ouvrir} />
      {(liste.length > nb || (!loin && !texte && tout.coupe)) && <Btn onClick={() => { setNb(nb + PAS); setLoin(true) }}>Voir plus loin</Btn>}
    </div>
  )
}
