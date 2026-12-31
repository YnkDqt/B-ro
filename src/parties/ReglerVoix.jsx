import { messageErreur } from '../noyau/erreurs.js'
import { Btn, Choix, Erreur, Modal, Question } from '../ui/atomes.jsx'
import { VOIX } from './useVoix.js'

const PUBLIC = [{ id: true, nom: 'Avec' }, { id: false, nom: 'Sans' }]

/** Choisir la voix de l'arbitre et le public ; chaque choix fait entendre un 180. voix : useVoix(). */
export function ReglerVoix({ voix, ouvert, onFermer }) {
  const { reglage, regler, erreur } = voix
  return (
    <Modal ouvert={ouvert && reglage !== null} titre="La voix des fléchettes" onFermer={onFermer} actions={<Btn variante="primaire" onClick={onFermer}>C’est bon</Btn>}>
      <p className="discret">Ton choix te suit sur tous tes appareils. Monte le son.</p>
      <Question titre="Qui annonce ?"><Choix libelle="Voix" options={VOIX} valeur={reglage?.voix} onChange={(v) => regler({ voix: v })} /></Question>
      {reglage?.voix !== 'non' && <Question titre="Le public ?"><Choix libelle="Public" options={PUBLIC} valeur={reglage?.public} onChange={(p) => regler({ public: p })} /></Question>}
      <Erreur>{messageErreur(erreur)}</Erreur>
    </Modal>
  )
}
