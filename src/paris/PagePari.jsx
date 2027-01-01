import { useState } from 'react'
import { creerPari, miser } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { jourLocal } from '../noyau/temps.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { echeance, FINS_PARI, finChoisie, nettoyerOptions, phraseLongue } from './regles.js'

/** « On parie » : oui ou non par défaut, ou de 2 à 6 réponses au choix. */
export function PagePari({ app }) {
  const { groupe, moi, allerA, retour, recharger } = app
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['Oui', 'Non'])
  const [libre, setLibre] = useState(false)
  const [choix, setChoix] = useState(0)
  const [delai, setDelai] = useState('semaine')
  const [jour, setJour] = useState('')
  const [gage, setGage] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  const fin = delai === 'date' ? finChoisie(jour) : echeance(delai)
  const longue = phraseLongue(fin)

  async function lancer() {
    const propres = nettoyerOptions(options)
    const mien = options[choix]?.trim() ?? ''
    if (question.trim().length < 3) return setErreur('Écris sur quoi vous pariez.')
    if (propres.length < 2) return setErreur('Il faut au moins 2 réponses différentes.')
    if (!propres.includes(mien)) return setErreur('Choisis ta réponse.')
    if (!fin) return setErreur('Choisis une date à venir, dans 50 ans au plus.')
    setOccupe(true)
    const { data: id, erreur: err } = await creerPari(groupe.id, question.trim(), propres, fin.toISOString(), gage.trim())
    if (err) { setOccupe(false); return setErreur(messageErreur(err)) }
    const { erreur: errMise } = await miser(id, propres.indexOf(mien) + 1)
    recharger()
    allerA('bravo', {
      joueurId: moi.id, sur: 'Pari lancé', gros: mien, titre: 'Tu t’es mouillé.',
      texte: errMise ? 'Le pari est lancé, mais ta réponse n’est pas passée : touche-la sur l’accueil.' : 'Les autres inscrits peuvent répondre à leur tour.',
    })
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>On parie</PageTitle>
      <Field libelle="Sur quoi ?" maxLength={140} value={question} placeholder="Mehdi arrive à l’heure samedi" onChange={(e) => { setErreur(null); setQuestion(e.target.value) }} />
      {libre ? (
        <Question titre="Les réponses possibles">
          {options.map((o, i) => (
            <Field key={i} libelle={`Réponse ${i + 1}`} maxLength={40} value={o} onChange={(e) => setOptions(options.map((x, k) => (k === i ? e.target.value : x)))} />
          ))}
          {options.length < 6 && <Btn onClick={() => setOptions([...options, ''])}>Ajouter une réponse</Btn>}
          <span className="fort">Toi, tu dis</span>
          <Choix libelle="Ta réponse" options={options.map((o, i) => ({ id: i, nom: o.trim() || `Réponse ${i + 1}` }))} valeur={choix} onChange={setChoix} />
        </Question>
      ) : (
        <Question titre="Toi, tu dis">
          <div className="duo">{options.map((o, i) => <button key={o} type="button" className="oui-non" aria-pressed={choix === i} onClick={() => setChoix(i)}>{o}</button>)}</div>
          <Btn variante="lien" onClick={() => { setLibre(true); setOptions(['', '']) }}>Mettre d’autres réponses</Btn>
        </Question>
      )}
      <Question titre="On saura quand ?"><Choix libelle="Fin du pari" options={FINS_PARI} valeur={delai} onChange={(id) => { setErreur(null); setDelai(id) }} /></Question>
      {delai === 'date' && <Field libelle="Quel jour ?" type="date" min={jourLocal()} value={jour} onChange={(e) => { setErreur(null); setJour(e.target.value) }} />}
      {longue && <p className="discret">{longue}</p>}
      <Field libelle="Ceux qui se trompent…" maxLength={140} value={gage} placeholder="font la vaisselle (facultatif)" onChange={(e) => setGage(e.target.value)} />
      <p className="discret">Jamais d’argent, seulement des gages.</p>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={lancer}>{occupe ? 'Envoi…' : 'Lancer le pari'}</Btn>
    </div>
  )
}
