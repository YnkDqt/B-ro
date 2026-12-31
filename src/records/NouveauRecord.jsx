import { useState } from 'react'
import { Btn, Choix, Erreur, Field, Question } from '../ui/atomes.jsx'
import { MESURES, erreurNouveau } from './catalogue.js'
import { ChoixCategorie } from './ChoixCategorie.jsx'

/** Record maison : nom, catégorie et façon de compter, tous libres. */
export function NouveauRecord({ nomDepart, categorieDepart = '', categories, disciplines, mot = 'Continuer', occupe = false, onCreer }) {
  const [nom, setNom] = useState(nomDepart)
  const [categorie, setCategorie] = useState(categorieDepart)
  const [mesure, setMesure] = useState(null)
  const [suffixe, setSuffixe] = useState('')
  const [erreur, setErreur] = useState(null)
  const m = MESURES.find((x) => x.id === mesure)

  function creer(e) {
    e.preventDefault()
    const msg = erreurNouveau({ nom, categorie, suffixe }, disciplines) ?? (m ? null : 'Choisis comment ça se compte.')
    if (msg) return setErreur(msg)
    onCreer({
      id: 'nouveau', idee: true, nom: nom.trim(), categorie: categorie.trim(), unite: m.unite, sens: m.sens,
      suffixe: m.suffixe ?? (m.unite === 'points' ? suffixe.trim() || null : null),
    })
  }

  return (
    <form className="carte" noValidate onSubmit={creer}>
      <span className="carte__titre">Votre record à vous</span>
      <Field libelle="Son nom" maxLength={30} value={nom} placeholder="Apnée, sieste, tacos…" onChange={(e) => setNom(e.target.value)} />
      <Question titre="Dans quelle catégorie ?"><ChoixCategorie categories={categories} valeur={categorie} onChange={setCategorie} /></Question>
      <Question titre="Ça se compte comment ?"><Choix libelle="Mesure" options={MESURES} valeur={mesure} onChange={setMesure} /></Question>
      {m?.unite === 'points' && !m.suffixe && <Field libelle="Unité (facultatif)" maxLength={10} value={suffixe} placeholder="m, kg, parts…" onChange={(e) => setSuffixe(e.target.value)} />}
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire" disabled={occupe}>{mot}</Btn>
    </form>
  )
}
