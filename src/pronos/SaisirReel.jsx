import { noterChampionnat } from '../noyau/base-pronos.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Erreur } from '../ui/atomes.jsx'
import { Places } from './Places.jsx'

/** Le vrai classement d'un championnat, du premier au dernier, à mettre à jour quand on veut. */
export function SaisirReel({ championnat: c, onFermer, onFini }) {
  const oublier = useOublier()
  const [choix, setChoix] = useSaisie(`reel-${c.id}`, c.reel ?? c.equipes.map(() => ''))
  const { agir, erreur, setErreur, occupe } = useAction(() => { oublier(); onFini() })
  const changer = (x) => { setErreur(null); setChoix(x) }
  return (
    <>
      <h2>Le vrai classement</h2>
      <p className="discret">Touche les équipes du premier au dernier. Tu peux le mettre à jour pendant la saison : les points suivent.</p>
      <Places libelle="Le vrai classement" equipes={c.equipes} choix={choix} onChange={changer} />
      <Erreur>{erreur}</Erreur>
      <div className="rangee">
        <Btn onClick={() => { oublier(); onFermer() }}>Annuler</Btn>
        <Btn variante="primaire" className="plein" disabled={occupe} onClick={() => (choix.includes('') ? setErreur('Range toutes les équipes, jusqu’à la dernière.') : agir(noterChampionnat(c.id, choix)))}>Enregistrer</Btn>
      </div>
      {choix.some(Boolean) && <Btn variante="danger" onClick={() => changer(choix.map(() => ''))}>Tout recommencer</Btn>}
    </>
  )
}
