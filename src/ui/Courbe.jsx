import { useEffect, useRef, useState } from 'react'
import { dateCourte } from '../noyau/temps.js'
import { styleJoueur } from './couleurs.js'
import { echelles, plusProche, trace, valeurA } from './courbe.js'

const HAUTEUR = 170
const NB_RONDS = 24

/**
 * Une ou plusieurs lignes dans le temps, à la couleur des joueurs ; le mieux est en haut. On touche pour lire une date.
 * series : [{ id, nom, joueur, points: [{ x (ms), y }] }] ; repere : { nom, points } en pointillé ; format : valeur → texte.
 */
export function Courbe({ series, repere = null, sens = 'max', format = String, libelle }) {
  const cadre = useRef(null)
  const [largeur, setLargeur] = useState(320)
  const [choisi, setChoisi] = useState(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLargeur(Math.max(200, e.contentRect.width)))
    o.observe(cadre.current)
    return () => o.disconnect()
  }, [])

  const e = echelles({ series, repere: repere?.points, sens }, largeur, HAUTEUR)
  const { instants, px, py, bornes, dates } = e
  const instant = choisi !== null && instants.includes(choisi) ? choisi : instants.at(-1)
  const lire = (ev) => setChoisi(plusProche(instants, px, ev.clientX - cadre.current.getBoundingClientRect().left))
  const clavier = (ev) => {
    const pas = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]
    if (!pas) return
    ev.preventDefault()
    setChoisi(instants[Math.max(0, Math.min(instants.length - 1, instants.indexOf(instant) + pas))])
  }
  const [haut, bas] = sens === 'min' ? bornes : [...bornes].reverse()

  return (
    <figure className="courbe" role="group" aria-label={libelle}>
      <div className="courbe__echelle discret"><span>{format(haut)}</span>{repere && <span className="courbe__repere">{repere.nom}</span>}</div>
      <div ref={cadre} className="courbe__cadre" tabIndex={0} role="slider" aria-label={`${libelle}, date`} aria-valuemin={0} aria-valuemax={instants.length - 1}
        aria-valuenow={instants.indexOf(instant)} aria-valuetext={dateCourte(instant)} onPointerDown={lire} onPointerMove={lire} onKeyDown={clavier}>
        <svg width={largeur} height={HAUTEUR} aria-hidden="true">
          <path className="courbe__grille" d={`M0 10H${largeur}M0 ${HAUTEUR - 10}H${largeur}`} />
          <path className="courbe__viseur" d={`M${px(instant)} 0V${HAUTEUR}`} />
          {repere && <path className="courbe__cible" d={trace(repere.points, e)} />}
          {series.map((s) => (
            <g key={s.id} style={styleJoueur(s.joueur)}>
              <path className="courbe__bord" d={trace(s.points, e)} />
              <path className="courbe__ligne" d={trace(s.points, e)} />
              {s.points.length <= NB_RONDS && series.length === 1 && s.points.map((p, i) => <circle key={i} className="courbe__point" cx={px(p.x)} cy={py(p.y)} r="4" />)}
              {valeurA(s.points, instant) !== null && <circle className="courbe__point" cx={px(instant)} cy={py(valeurA(s.points, instant))} r="6" />}
            </g>
          ))}
        </svg>
      </div>
      <div className="courbe__echelle discret"><span>{format(bas)}</span><span>{dateCourte(dates[0])} au {dateCourte(dates[1])}</span></div>
      <figcaption className="courbe__lecture" aria-live="polite">
        <span className="discret">{dateCourte(instant)}</span>
        {series.map((s) => {
          const v = valeurA(s.points, instant)
          return v !== null && <span key={s.id} className="courbe__serie"><i style={styleJoueur(s.joueur)} />{series.length > 1 && s.nom} <b>{format(v)}</b></span>
        })}
      </figcaption>
    </figure>
  )
}
