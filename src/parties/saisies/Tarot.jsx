import { useState } from 'react'
import { Btn, Choix, Erreur, Field, Question } from '../../ui/atomes.jsx'
import { Puces } from '../../ui/joueur.jsx'
import { CONTRATS } from '../moteurs/manches.js'

const BOUTS = [0, 1, 2, 3].map((n) => ({ id: n, nom: String(n) }))
const PETIT = [{ id: null, nom: 'Non' }, { id: 'attaque', nom: 'Attaque' }, { id: 'defense', nom: 'Défense' }]
const POIGNEES = [{ id: 0, nom: 'Aucune' }, { id: 20, nom: 'Simple' }, { id: 30, nom: 'Double' }, { id: 40, nom: 'Triple' }]
const CHELEMS = [{ id: 0, nom: 'Non' }, { id: 200, nom: 'Fait, pas annoncé' }, { id: 400, nom: 'Annoncé et fait' }, { id: -200, nom: 'Annoncé, raté' }]

/** Une donne de tarot : l'app applique le barème et répartit les points, à 3, 4 ou 5. */
export function FormulaireTarot({ camps, jouer }) {
  const [d, setD] = useState({ preneur: null, appele: null, contrat: '1', bouts: null, petit: null, poignee: 0, chelem: 0 })
  const [points, setPoints] = useState('')
  const [plus, setPlus] = useState(false)
  const [erreur, setErreur] = useState(null)
  const maj = (cle) => (v) => { setErreur(null); setD({ ...d, [cle]: v }) }
  const joueurs = camps.map((c, i) => ({ ...c.joueur, id: i, nom: c.nom }))

  function valider(e) {
    e.preventDefault()
    if (d.preneur === null) return setErreur('Touche qui a pris.')
    if (d.bouts === null) return setErreur('Combien de bouts pour l’attaque ?')
    if (points === '' || Number(points) > 91) return setErreur('Entre 0 et 91 points.')
    jouer({ ...d, contrat: Number(d.contrat), points: Number(points) })
  }
  return (
    <form className="pile" noValidate onSubmit={valider}>
      <Question titre="Qui a pris ?"><Puces joueurs={joueurs} choisis={[d.preneur]} libelle="Preneur" onChoix={maj('preneur')} /></Question>
      {camps.length === 5 && <Question titre="Avec qui ? (rien si seul)"><Puces joueurs={joueurs} choisis={[d.appele]} pris={[d.preneur]} libelle="Partenaire" onChoix={(i) => maj('appele')(d.appele === i ? null : i)} /></Question>}
      <Question titre="Contrat"><Choix libelle="Contrat" options={CONTRATS} valeur={d.contrat} onChange={maj('contrat')} /></Question>
      <Question titre="Bouts de l’attaque"><Choix libelle="Bouts" options={BOUTS} valeur={d.bouts} onChange={maj('bouts')} /></Question>
      <Field libelle="Points de l’attaque" aide="Arrondis au point entier, sur 91." inputMode="numeric" value={points} onChange={(e) => { setErreur(null); setPoints(e.target.value.replace(/\D/g, '').slice(0, 2)) }} />
      {plus ? (
        <>
          <Question titre="Petit au bout"><Choix libelle="Petit au bout" options={PETIT} valeur={d.petit} onChange={maj('petit')} /></Question>
          <Question titre="Poignée"><Choix libelle="Poignée" options={POIGNEES} valeur={d.poignee} onChange={maj('poignee')} /></Question>
          <Question titre="Chelem"><Choix libelle="Chelem" options={CHELEMS} valeur={d.chelem} onChange={maj('chelem')} /></Question>
        </>
      ) : <Btn onClick={() => setPlus(true)}>Petit au bout, poignée, chelem</Btn>}
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire">Ajouter la donne</Btn>
    </form>
  )
}
