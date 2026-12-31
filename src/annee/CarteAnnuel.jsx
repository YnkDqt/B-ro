import { avancement, phraseAnnuel } from './regles.js'

/** Un objectif et sa barre, à la couleur de la personne (héritée du parent). nbMots : mots laissés dessus. */
export function CarteAnnuel({ objectif, nbMots = 0, onOuvrir }) {
  const { part, atteint, texte } = avancement(objectif)
  const Balise = onOuvrir ? 'button' : 'div'
  return (
    <Balise className="carte annuel" {...(onOuvrir ? { type: 'button', onClick: onOuvrir } : {})}>
      <span className="annuel__haut"><b>{phraseAnnuel(objectif)}</b><span className="gros">{atteint ? 'Tenu' : `${Math.floor(part * 100)}\u00a0%`}</span></span>
      <span className="jauge" aria-hidden="true"><span style={{ width: `${part * 100}%` }} /></span>
      <span className="discret">{texte}{nbMots > 0 && `. ${nbMots} mot${nbMots > 1 ? 's' : ''}`}</span>
    </Balise>
  )
}
