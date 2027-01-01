import { Btn, Modal } from '../ui/atomes.jsx'
import { Photo } from './Photo.jsx'

/** Une preuve en grand. */
export function VoirPreuve({ chemin, onFermer }) {
  return (
    <Modal ouvert titre="La photo" onFermer={onFermer} actions={<Btn onClick={onFermer}>Fermer</Btn>}>
      <Photo chemin={chemin} texte="Preuve du record" />
    </Modal>
  )
}
