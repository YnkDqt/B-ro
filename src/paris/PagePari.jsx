import { useState } from 'react'
import { enumerer, joueurDe, joueursActifs } from '../groupes/joueurs.js'
import { creerPari } from '../noyau/base-paris.js'
import { messageErreur } from '../noyau/erreurs.js'
import { erreurJour, jourLocal } from '../noyau/temps.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { echeance, FINS_PARI, finChoisie, nettoyerOptions, phraseLongue } from './regles.js'

const TOUS = { id: 'tous', nom: 'Tout le groupe' }

/** « On parie » : oui ou non par défaut, ou de 2 à 6 réponses au choix ; avec tout le groupe, ou seulement quelques personnes. */
export function PagePari({ app }) {
  const { groupe, moi, allerA, retour, recharger } = app
  const oublier = useOublier()
  const [question, setQuestion] = useSaisie('question', '')
  const [options, setOptions] = useSaisie('options', ['Oui', 'Non'])
  const [libre, setLibre] = useSaisie('libre', false)
  const [choix, setChoix] = useSaisie('choix', 0)
  const [avec, setAvec] = useSaisie('avec', [])
  const [dits, setDits] = useSaisie('dits', {})
  const [delai, setDelai] = useSaisie('delai', 'semaine')
  const [jour, setJour] = useSaisie('jour', '')
  const [debut, setDebut] = useSaisie('debut', null)
  const [gage, setGage] = useSaisie('gage', '')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  const fin = delai === 'date' ? finChoisie(jour) : echeance(delai)
  const longue = phraseLongue(fin)

  const potes = joueursActifs(groupe, moi.id).filter((j) => j.id !== moi.id)
  // Un pote sans compte ne peut pas répondre : j'écris sa réponse. Face à face avec deux réponses, c'est l'autre par défaut.
  const sansCompte = avec.map((id) => joueurDe(groupe, id)).filter((j) => !j.user_id)
  const ditDe = (id) => dits[id] ?? (options.length === 2 && avec.length === 1 ? 1 - choix : null)
  const reponses = options.map((o, i) => ({ id: i, nom: o.trim() || `Réponse ${i + 1}` }))
  const basculer = (id) => { setErreur(null); setAvec(id === TOUS.id ? [] : avec.includes(id) ? avec.filter((x) => x !== id) : [...avec, id]) }

  async function lancer() {
    const propres = nettoyerOptions(options)
    const mien = options[choix]?.trim() ?? ''
    if (question.trim().length < 3) return setErreur('Écris sur quoi vous pariez.')
    if (propres.length < 2) return setErreur('Il faut au moins 2 réponses différentes.')
    if (!propres.includes(mien)) return setErreur('Choisis ta réponse.')
    const numero = (i) => propres.indexOf(options[i]?.trim() ?? '') + 1
    const muet = sansCompte.find((j) => !numero(ditDe(j.id)))
    if (muet) return setErreur(`Choisis ce que dit ${muet.nom}.`)
    if (!fin) return setErreur('Choisis une date à venir, dans 50 ans au plus.')
    if (debut !== null && erreurJour(debut)) return setErreur('Écris quand le pari a commencé : une date passée.')
    setOccupe(true)
    const { erreur: err } = await creerPari(groupe.id, {
      question: question.trim(), options: propres, verdictLe: fin.toISOString(), gage: gage.trim(), debut, entre: avec.length ? avec : null,
      mises: Object.fromEntries([[moi.id, numero(choix)], ...sansCompte.map((j) => [j.id, numero(ditDe(j.id))])]),
    })
    if (err) { setOccupe(false); return setErreur(messageErreur(err)) }
    oublier()
    recharger()
    allerA('bravo', {
      joueurId: moi.id, sur: 'Pari lancé', gros: mien, titre: 'Tu t’es mouillé.',
      texte: !avec.length ? 'Les autres inscrits peuvent répondre à leur tour.' : sansCompte.length === avec.length ? 'Les réponses sont notées.' : `À ${enumerer(avec.map((id) => joueurDe(groupe, id)).filter((j) => j.user_id).map((j) => j.nom))} de répondre.`,
    })
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>On parie</PageTitle>
      <Field libelle="Sur quoi ?" maxLength={140} value={question} placeholder="Mehdi arrive à l’heure samedi" onChange={(e) => { setErreur(null); setQuestion(e.target.value) }} />
      {potes.length > 0 && (
        <Question titre="Avec qui ?">
          <Puces joueurs={[TOUS, ...potes]} choisis={avec.length ? avec : [TOUS.id]} libelle="Avec qui ?" onChoix={basculer} />
          {avec.length > 0 && <span className="discret">Le groupe voit le pari, mais il se joue entre vous.</span>}
        </Question>
      )}
      {libre ? (
        <Question titre="Les réponses possibles">
          {options.map((o, i) => (
            <Field key={i} libelle={`Réponse ${i + 1}`} maxLength={40} value={o} onChange={(e) => setOptions(options.map((x, k) => (k === i ? e.target.value : x)))} />
          ))}
          {options.length < 6 && <Btn onClick={() => setOptions([...options, ''])}>Ajouter une réponse</Btn>}
          <span className="fort">Toi, tu dis</span>
          <Choix libelle="Ta réponse" options={reponses} valeur={choix} onChange={setChoix} />
        </Question>
      ) : (
        <Question titre="Toi, tu dis">
          <div className="duo">{options.map((o, i) => <button key={o} type="button" className="oui-non" aria-pressed={choix === i} onClick={() => setChoix(i)}>{o}</button>)}</div>
          <Btn variante="lien" onClick={() => { setLibre(true); setOptions(['', '']) }}>Mettre d’autres réponses</Btn>
        </Question>
      )}
      {sansCompte.map((j) => (
        <Question key={j.id} titre={`${j.nom} dit`}>
          <Choix libelle={`Réponse de ${j.nom}`} options={reponses} valeur={ditDe(j.id)} onChange={(i) => { setErreur(null); setDits({ ...dits, [j.id]: i }) }} />
          <span className="discret">{j.nom} n’a pas de compte : tu notes sa réponse.</span>
        </Question>
      ))}
      <Question titre="On saura quand ?"><Choix libelle="Fin du pari" options={FINS_PARI} valeur={delai} onChange={(id) => { setErreur(null); setDelai(id) }} /></Question>
      {delai === 'date' && <Field libelle="Quel jour ?" type="date" min={jourLocal()} value={jour} onChange={(e) => { setErreur(null); setJour(e.target.value) }} />}
      {debut === null ? <Btn variante="lien" onClick={() => setDebut('')}>Il a déjà commencé</Btn> : (
        <>
          <Field libelle="Commencé quand ?" type="date" max={jourLocal()} value={debut} onChange={(e) => { setErreur(null); setDebut(e.target.value) }} />
          <Btn variante="lien" onClick={() => { setErreur(null); setDebut(null) }}>Non, il commence aujourd’hui</Btn>
        </>
      )}
      {longue && <p className="discret">{longue}</p>}
      <Field libelle="Ceux qui se trompent…" maxLength={140} value={gage} placeholder="font la vaisselle (facultatif)" onChange={(e) => setGage(e.target.value)} />
      <p className="discret">Jamais d’argent, seulement des gages.</p>
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" disabled={occupe} onClick={lancer}>{occupe ? 'Envoi…' : 'Lancer le pari'}</Btn>
    </div>
  )
}
