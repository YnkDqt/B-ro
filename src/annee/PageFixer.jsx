import { useMoi } from '../moi/useMoi.js'
import { creerAnnuel } from '../noyau/base-annee.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { catalogue, cleRecord } from '../records/catalogue.js'
import { ChoixActivite } from '../records/ChoixActivite.jsx'
import { SaisieValeur } from '../records/SaisieValeur.jsx'
import { afficherValeur, lireNombre, valeurSaisie } from '../records/valeurs.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { erreurAnnuel, miens, phraseAnnuel } from './regles.js'

const GENRES = [{ id: 'marque', nom: 'Battre une marque' }, { id: 'total', nom: 'Cumuler sur l’année' }, { id: 'fois', nom: 'Le faire une fois' }]
const PARTAGES = [{ id: true, nom: 'La bande' }, { id: false, nom: 'Juste moi' }]

/** Se fixer un objectif pour l'année. params : annee, et cle (cleRecord) si l'on vient d'un record perso. */
export function PageFixer({ app, params }) {
  const { groupe, userId, donnees, retour, recharger } = app
  const { annee } = params
  const { persos } = useMoi(app)
  const oublier = useOublier()
  const [genre, setGenre] = useSaisie('genre', 'marque')
  const [cle, setCle] = useSaisie('cle', params.cle ?? '')
  const [champs, setChamps] = useSaisie('champs', {})
  const [nom, setNom] = useSaisie('nom', '')
  const [total, setTotal] = useSaisie('total', '')
  const [suffixe, setSuffixe] = useSaisie('suffixe', '')
  const [partage, setPartage] = useSaisie('partage', true)
  const { agir, erreur, setErreur, occupe } = useAction(() => { oublier(); recharger(); retour() })
  const avec = (changer) => (v) => { setErreur(null); changer(v) }

  // Records du groupe et idées, puis mes records d'ailleurs.
  const duGroupe = catalogue(groupe)
  const cles = new Set(duGroupe.map(cleRecord))
  const records = [...duGroupe, ...persos.filter((p) => !cles.has(p.cle)).map((p) => p.record)].map((r) => ({ ...r, id: cleRecord(r) }))
  const record = records.find((r) => r.id === cle)
  const meilleure = persos.find((p) => p.cle === cle)?.meilleure.valeur

  const objectif = genre === 'marque'
    ? { genre, nom: record?.nom ?? '', cible: record ? valeurSaisie(champs, record) : null, unite: record?.unite, sens: record?.sens, suffixe: record?.suffixe }
    : { genre: 'total', nom: nom.trim(), cible: genre === 'fois' ? 1 : lireNombre(total), unite: 'points', sens: 'max', suffixe: genre === 'fois' ? null : suffixe.trim() }

  function creer() {
    const message = erreurAnnuel(objectif, meilleure, miens(donnees.annuels, userId, annee))
    if (message) return setErreur(message)
    agir(creerAnnuel({ ...objectif, annee }, partage ? groupe.id : null))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>Objectif {annee}</PageTitle>
      <Choix libelle="Genre d’objectif" options={GENRES} valeur={genre} onChange={avec(setGenre)} />
      {genre === 'marque' && (
        <>
          <ChoixActivite libelle="Sur quel record ?" records={records} valeur={cle} onChange={avec((c) => { setCle(c); setChamps({}) })} />
          {record && (
            <Question titre={record.sens === 'min' ? 'Tu veux faire, au plus' : 'Tu veux faire, au moins'}>
              {meilleure !== undefined && <p className="discret">Ta meilleure marque : {afficherValeur(meilleure, record)}</p>}
              <SaisieValeur record={record} champs={champs} onChange={avec(setChamps)} />
            </Question>
          )}
        </>
      )}
      {genre !== 'marque' && <Field libelle={genre === 'fois' ? 'Quoi ?' : 'Cumuler quoi ?'} placeholder={genre === 'fois' ? 'Finir un marathon' : 'Courir'} maxLength={40} autoComplete="off" value={nom} onChange={(e) => avec(setNom)(e.target.value)} />}
      {genre === 'total' && (
        <div className="duo">
          <Field libelle="Combien ?" inputMode="decimal" placeholder="1000" maxLength={12} autoComplete="off" value={total} onChange={(e) => avec(setTotal)(e.target.value)} />
          <Field libelle="Unité" placeholder="km, livres…" maxLength={10} autoComplete="off" value={suffixe} onChange={(e) => avec(setSuffixe)(e.target.value)} />
        </div>
      )}
      <Question titre="Qui le voit ?">
        <Choix libelle="Qui le voit ?" options={PARTAGES} valeur={partage} onChange={setPartage} />
        <p className="discret">{partage ? `${groupe.nom} verra l’objectif et ton avancement. Pas de points au classement : juste ta parole.` : 'Tu pourras le partager plus tard.'}</p>
      </Question>
      {objectif.nom.length > 1 && objectif.cible !== null && <p className="fort">En {annee} : {phraseAnnuel(objectif)}</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={creer}>{occupe ? 'Enregistrement…' : 'Je m’engage'}</Btn>
    </div>
  )
}
