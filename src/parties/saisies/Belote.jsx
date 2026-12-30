import { useState } from 'react'
import { Btn, Choix, Erreur, Field, Question } from '../../ui/atomes.jsx'

/** Une donne de belote : qui a pris, combien, belote, capot. L'app calcule le reste, dedans compris. */
export function FormulaireBelote({ camps, jouer }) {
  const [preneur, setPreneur] = useState(null)
  const [points, setPoints] = useState('')
  const [belote, setBelote] = useState(null)
  const [capot, setCapot] = useState(null)
  const [erreur, setErreur] = useState(null)
  const equipes = camps.map((c, i) => ({ id: i, nom: c.nom }))
  const personne = { id: null, nom: 'Personne' }

  function valider(e) {
    e.preventDefault()
    if (preneur === null) return setErreur('Touche l’équipe qui a pris.')
    const p = Number(points)
    if (capot === null && (points === '' || p > 162)) return setErreur('Entre 0 et 162 points, dix de der compris.')
    jouer({ preneur, points: capot === null ? p : 0, belote, capot })
  }
  return (
    <form className="pile" noValidate onSubmit={valider}>
      <Question titre="Qui a pris ?"><Choix libelle="Preneur" options={equipes} valeur={preneur} onChange={(v) => { setErreur(null); setPreneur(v) }} /></Question>
      {capot === null && <Field libelle="Points de l’équipe qui a pris" aide="Sans la belote, dix de der compris." inputMode="numeric" value={points} onChange={(e) => { setErreur(null); setPoints(e.target.value.replace(/\D/g, '').slice(0, 3)) }} />}
      <Question titre="Belote et rebelote"><Choix libelle="Belote" options={[personne, ...equipes]} valeur={belote} onChange={setBelote} /></Question>
      <Question titre="Capot"><Choix libelle="Capot" options={[personne, ...equipes]} valeur={capot} onChange={setCapot} /></Question>
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire">Ajouter la donne</Btn>
    </form>
  )
}
