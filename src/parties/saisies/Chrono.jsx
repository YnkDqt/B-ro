import { useEffect, useState } from 'react'
import { afficherValeur, lireTemps, tempsTape } from '../../records/valeurs.js'
import { texteRang } from '../../resultats/places.js'
import { Btn, Erreur, Field, Modal } from '../../ui/atomes.jsx'
import { styleJoueur } from '../../ui/couleurs.js'
import { resumesCourse, texteParcours } from '../course.js'
import { campsFinaux } from '../moteurs/index.js'

const depuis = (depart) => Math.max(0.1, Math.round((Date.now() - depart) / 100) / 10)
const horloge = (s) => afficherValeur(Math.floor(s), { unite: 'temps' })

/** Une course : Départ, puis on touche chaque nom à l'arrivée ; ou chacun donne le temps de sa montre. */
export function SaisieChrono({ partie, etat, camps, jouer }) {
  const [maintenant, setMaintenant] = useState(() => Date.now())
  const [regle, setRegle] = useState(null) // { camp, temps, erreur } : le temps qu'on écrit
  const lancee = etat.depart !== null && !etat.fini
  useEffect(() => {
    if (!lancee) return
    const t = setInterval(() => setMaintenant(Date.now()), 250)
    return () => clearInterval(t)
  }, [lancee])

  const resumes = resumesCourse(partie, etat)
  const rangs = campsFinaux(partie, etat).map((c) => c.rang)
  const attente = (i) => etat.camps[i].s === null && !etat.camps[i].abandon
  const arrives = camps.map((_, i) => i).filter((i) => !attente(i)).sort((a, b) => rangs[a] - rangs[b])
  const enCourse = camps.map((_, i) => i).filter(attente)
  const parcours = texteParcours(partie)

  function noter() {
    const s = lireTemps(regle.temps)
    if (!s) return setRegle({ ...regle, erreur: 'Écris un temps, comme 52:30.' })
    jouer({ camp: regle.camp, s })
    setRegle(null)
  }

  return (
    <>
      {parcours && <p className="fort">{parcours}</p>}
      {lancee && <p className="chrono gros" role="timer">{horloge(Math.max(0, (maintenant - etat.depart) / 1000))}</p>}
      {etat.depart === null && arrives.length === 0 && (
        <>
          <button type="button" className="touche touche--ok chrono__depart" onClick={() => { const depart = Date.now(); setMaintenant(depart); jouer({ depart }) }}>Départ</button>
          <p className="discret">Quelqu’un reste à l’arrivée ? Lancez le chrono ici. Tout le monde court ? Notez les temps de vos montres après.</p>
        </>
      )}
      {arrives.map((i) => (
        <div key={camps[i].nom} className="ligne">
          <span className="trait-couleur" style={styleJoueur(camps[i].joueur)} />
          <span className="ligne__libelle">
            <b>{etat.camps[i].abandon ? '' : `${texteRang(rangs[i], rangs.filter((r) => r === rangs[i]).length > 1)}, `}{camps[i].nom}</b><br />
            <span className="discret petit">{resumes[i]}</span>
          </span>
          {etat.camps[i].s !== null && <span className="gros">{afficherValeur(Math.round(etat.camps[i].s), { unite: 'temps' })}</span>}
          <Btn variante="lien" aria-label={`Changer le temps : ${camps[i].nom}`} onClick={() => setRegle({ camp: i, temps: '' })}>Changer</Btn>
        </div>
      ))}
      {lancee && enCourse.length > 0 && <p>Touche un nom quand il passe la ligne.</p>}
      {enCourse.map((i) => (
        <div key={camps[i].nom} className="coureur">
          {lancee
            ? <button type="button" className="touche touche--couleur" style={styleJoueur(camps[i].joueur)} onClick={() => jouer({ camp: i, s: depuis(etat.depart) })}>{camps[i].nom}</button>
            : <span className="coureur__nom" style={styleJoueur(camps[i].joueur)}>{camps[i].nom}</span>}
          <Btn aria-label={`Écrire le temps : ${camps[i].nom}`} onClick={() => setRegle({ camp: i, temps: '' })}>Temps</Btn>
        </div>
      ))}
      <Modal ouvert={regle !== null} titre={regle ? `Le temps : ${camps[regle.camp].nom}` : ''} onFermer={() => setRegle(null)}>
        {regle && (
          <form className="pile" onSubmit={(e) => { e.preventDefault(); noter() }}>
            <Field geant libelle="Tape juste les chiffres : 5230 donne 52:30" inputMode="numeric" autoComplete="off" placeholder="0:00" value={regle.temps} onChange={(e) => setRegle({ camp: regle.camp, temps: tempsTape(e.target.value) })} />
            <Erreur>{regle.erreur}</Erreur>
            <Btn type="submit" variante="primaire">Noter ce temps</Btn>
            <Btn onClick={() => { jouer({ camp: regle.camp, abandon: true }); setRegle(null) }}>Abandon</Btn>
          </form>
        )}
      </Modal>
    </>
  )
}
