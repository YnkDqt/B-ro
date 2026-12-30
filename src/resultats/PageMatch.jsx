import { useState } from 'react'
import { ELO_DEPART, moyenne, texteDelta, variationsElo } from '../classements/elo.js'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { enumerer, joueurDe, joueursActifs, nommer } from '../groupes/joueurs.js'
import { ajouterDiscipline } from '../noyau/base-groupes.js'
import { corrigerResultat, saisirResultat } from '../noyau/base-resultats.js'
import { messageErreur } from '../noyau/erreurs.js'
import { cleNom } from '../records/catalogue.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { chacunPourSoi, jeuxProposes } from './jeux.js'
import { OrdreArrivee } from './OrdreArrivee.jsx'
import { attendus, cotesDe } from './phrases.js'
import { campsDepuisPlaces, erreurPlaces, placesDe } from './places.js'
import { construireCamps, erreurSaisie } from './regles.js'

const AUTRE = 'autre'
const chiffres = (t, n = 5) => t.replace(/\D/g, '').slice(0, n)

/** État de départ : une correction, une revanche (params.a, params.b, params.jeu) ou une page blanche avec moi en gagnant. */
function depart({ resultat, params, moi, jeux, resultats }) {
  if (resultat) {
    const { nul, a, b } = cotesDe(resultat)
    const ordre = resultat.camps.length > 2
    return {
      jeuId: resultat.discipline_id, ordre, nul: nul && !ordre, a: ordre ? [] : a.joueurs, b: ordre ? [] : b.joueurs,
      scores: [a.score ?? '', b.score ?? ''].map(String), places: ordre ? placesDe(resultat).sort((x, y) => x.place - y.place) : [],
    }
  }
  const jeu = jeux.find((j) => j.id === params.jeu) ?? jeux[0]
  return {
    jeuId: jeu.id, ordre: !params.b && chacunPourSoi(jeu, resultats), nul: false, a: params.a ?? [moi.id], b: params.b ?? [],
    scores: [String(jeu.score_victoire ?? ''), ''], places: [],
  }
}

/** « On a joué » : à quoi, qui a gagné, contre qui, le score. Sert aussi à corriger. */
export function PageMatch({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const resultat = donnees.resultats.find((r) => r.id === params.corriger)
  const jeux = jeuxProposes(groupe.disciplines, donnees.resultats)
  const [s, setS] = useState(() => depart({ resultat, params, moi, jeux, resultats: donnees.resultats }))
  const [nomJeu, setNomJeu] = useState('')
  const [ajout, setAjout] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }

  const joueurs = joueursActifs(groupe, moi.id)
  const nom = nommer(groupe, moi.id)
  const jeu = jeux.find((j) => j.id === s.jeuId)
  const equipes = [s.a, s.b]
  const eloDe = (id) => Number(donnees.elo.find((e) => e.joueur_id === id && e.discipline_id === s.jeuId)?.valeur ?? ELO_DEPART)
  const valide = !erreurSaisie({ equipes, gagnant: s.nul ? 'egalite' : 0 })
  const points = !s.ordre && valide && Math.abs(variationsElo(equipes.map((e, i) => ({ moy: moyenne(e.map(eloDe)), rang: s.nul ? 1 : i + 1 })))[0])

  function choisirJeu(id) {
    const j = jeux.find((x) => x.id === id)
    maj({ jeuId: id, scores: [String(j?.score_victoire ?? ''), ''], ordre: j ? chacunPourSoi(j, donnees.resultats) : false })
  }
  const basculer = (camp) => (id) => maj({ [camp]: s[camp].includes(id) ? s[camp].filter((x) => x !== id) : [...s[camp], id] })

  /** Identifiant du jeu ; un nouveau jeu n'est créé qu'à l'enregistrement. */
  async function jeuEnBase() {
    if (jeu && !jeu.idee) return { id: jeu.id }
    const n = (jeu?.nom ?? nomJeu).trim()
    if (n.length < 2 || n.length > 30) return { message: 'Écris le nom du jeu (2 à 30 caractères).' }
    const connu = groupe.disciplines.find((d) => d.mode === 'match' && !d.archivee && cleNom(d.nom) === cleNom(n))
    if (connu) return { id: connu.id }
    const { id, erreur: err } = await ajouterDiscipline(groupe.id, { nom: n })
    return { id, message: messageErreur(err) }
  }

  async function enregistrer() {
    const msg = s.ordre ? erreurPlaces(s.places) : erreurSaisie({ equipes, gagnant: s.nul ? 'egalite' : 0 })
    if (msg) return setErreur(msg)
    const scores = s.nul ? [] : s.scores.map((x) => (x === '' ? null : Number(x)))
    if (scores[0] !== null && scores[1] !== null && scores[1] > scores[0]) return setErreur('Le score des gagnants est plus petit que celui des perdants.')
    setOccupe(true)
    const { id: jeuId, message } = await jeuEnBase()
    if (message) { setOccupe(false); return setErreur(message) }
    const camps = s.ordre ? campsDepuisPlaces(s.places) : construireCamps({ equipes, gagnant: s.nul ? 'egalite' : 0, scores })
    const { erreur: err } = await (resultat ? corrigerResultat(resultat.id, camps, jeuId) : saisirResultat(groupe.id, jeuId, camps))
    setOccupe(false)
    if (err) return setErreur(messageErreur(err))
    recharger()
    const gagnants = camps.filter((c) => c.rang === 1).flatMap((c) => c.joueurs)
    const tousPremiers = camps.every((c) => c.rang === 1)
    const qui = attendus(camps.map((c) => c.joueurs), groupe.joueurs, moi.id)
    const complet = !s.ordre && !s.nul && scores[0] !== null && scores[1] !== null
    allerA('bravo', {
      joueurId: gagnants[0], sur: jeu?.nom ?? nomJeu.trim(), gros: tousPremiers ? 'Égalité' : complet ? `${scores[0]}/${scores[1]}` : joueurDe(groupe, gagnants[0]).nom,
      titre: tousPremiers ? 'Personne ne lâche rien.' : `Victoire de ${enumerer(gagnants.map((id) => joueurDe(groupe, id).nom))}`,
      texte: qui.length ? `${enumerer(qui.map((j) => j.nom))} ${qui.length > 1 ? 'peuvent' : 'peut'} confirmer, et ça compte.` : 'Personne en face n’a de compte : ça compte tout de suite.',
      mot: 'Voir le classement', vers: 'classement', versParams: { jeu: jeuId },
    })
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{resultat ? 'Corriger' : 'On a joué'}</PageTitle>
      <Question titre="À quoi ?">
        <Choix libelle="Jeu" options={[...jeux, { id: AUTRE, nom: 'Autre jeu' }]} valeur={s.jeuId} onChange={choisirJeu} />
        {s.jeuId === AUTRE && <Field libelle="Nom du jeu" maxLength={30} value={nomJeu} placeholder="Uno, FIFA, belote…" onChange={(e) => { setErreur(null); setNomJeu(e.target.value) }} />}
      </Question>

      {s.ordre ? (
        <OrdreArrivee joueurs={joueurs} places={s.places} onChange={(places) => maj({ places })} />
      ) : (
        <>
          <Question titre={s.nul ? 'Premier camp' : 'Qui a gagné ?'}>
            <Puces joueurs={joueurs} choisis={s.a} pris={s.b} libelle={s.nul ? 'Premier camp' : 'Gagnants'} onChoix={basculer('a')} />
          </Question>
          <Question titre={s.nul ? 'Deuxième camp' : 'Contre qui ?'}>
            <Puces joueurs={joueurs} choisis={s.b} pris={s.a} libelle={s.nul ? 'Deuxième camp' : 'Perdants'} onChoix={basculer('b')} />
          </Question>
          {!s.nul && (
            <div className="duo">
              <Field libelle="Score gagnant" inputMode="numeric" placeholder="facultatif" value={s.scores[0]} onChange={(e) => maj({ scores: [chiffres(e.target.value), s.scores[1]] })} />
              <Field libelle="Score perdant" inputMode="numeric" placeholder="facultatif" value={s.scores[1]} onChange={(e) => maj({ scores: [s.scores[0], chiffres(e.target.value)] })} />
            </div>
          )}
        </>
      )}

      <div className="rangee rangee--serree">
        <Btn onClick={() => maj({ ordre: !s.ordre })}>{s.ordre ? 'Par équipes' : 'Chacun pour soi'}</Btn>
        <Btn onClick={() => setAjout(!ajout)} aria-expanded={ajout}>Il manque quelqu’un</Btn>
        {!s.ordre && <Btn onClick={() => maj({ nul: !s.nul })}>{s.nul ? 'Quelqu’un a gagné' : 'Égalité'}</Btn>}
      </div>
      {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      {!s.nul && points > 0.5 && <p className="discret">Cette victoire vaut {Math.round(points)} point{Math.round(points) > 1 ? 's' : ''} : {texteDelta(points)} pour {enumerer(s.a.map(nom))}, {texteDelta(-points)} pour {enumerer(s.b.map(nom))}.</p>}
      {resultat && !resultat.auto && resultat.statut === 'confirme' && <p className="discret">Après correction, un adversaire devra confirmer à nouveau.</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </div>
  )
}
