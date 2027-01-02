import { useState } from 'react'
import { ELO_DEPART, moyenne, texteDelta, variationsElo } from '../classements/elo.js'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { enumerer, joueursActifs, joueursAvec, nommer } from '../groupes/joueurs.js'
import { enTemps, tousLesJeux } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { corrigerResultat, saisirResultat } from '../noyau/base-resultats.js'
import { finirSaisonJeu } from '../noyau/base-saisons.js'
import { messageErreur } from '../noyau/erreurs.js'
import { dateChoisie, dateCorrigee, erreurJour, jourLocal } from '../noyau/temps.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { lireTemps, tempsTape } from '../records/valeurs.js'
import { Btn, Choix, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { chacunPourSoi } from './jeux.js'
import { OrdreArrivee } from './OrdreArrivee.jsx'
import { bravoMatch, cotesDe, revancheDe } from './phrases.js'
import { campsDepuisPlaces, erreurPlaces, placesDe } from './places.js'
import { construireCamps, erreurSaisie } from './regles.js'
import { ecrireScore, tempsMelanges } from './scores.js'

const AUTRE = 'autre'
const chiffres = (t, n = 5) => t.replace(/\D/g, '').slice(0, n)

/** État de départ : une correction, une revanche (params.a, params.b, params.jeu), la fin d'une saison (params.saison) ou une page blanche avec moi en gagnant. */
function depart({ resultat, params, moi, jeux, resultats }) {
  if (resultat) {
    const { nul, a, b } = cotesDe(resultat)
    const ordre = resultat.camps.length > 2
    const ecrit = (score) => String(ecrireScore(score, enTemps(jeux.find((j) => j.id === resultat.discipline_id))) ?? '')
    return {
      jeuId: resultat.discipline_id, ordre, nul: nul && !ordre, a: ordre ? [] : a.joueurs, b: ordre ? [] : b.joueurs,
      scores: [a.score, b.score].map(ecrit), places: ordre ? placesDe(resultat).sort((x, y) => x.place - y.place).map((p) => ({ ...p, temps: ecrit(p.score) })) : [],
    }
  }
  const jeu = jeux.find((j) => j.id === params.jeu) ?? jeux[0]
  return {
    jeuId: jeu.id, ordre: Boolean(params.saison) || (!params.b && chacunPourSoi(jeu, resultats)), nul: false, a: params.a ?? [moi.id], b: params.b ?? [],
    scores: [String(jeu.score_victoire ?? ''), ''], places: [],
  }
}

/** « On a joué » : à quoi, qui a gagné, contre qui, le score. Sert aussi à corriger. */
export function PageMatch({ app, params }) {
  const { groupe, moi, donnees, allerA, retour, recharger } = app
  const resultat = params.corriger
  const saison = params.saison
  const jeux = tousLesJeux(groupe.disciplines, donnees.resultats)
  const oublier = useOublier()
  const [s, setS] = useSaisie('s', () => depart({ resultat, params, moi, jeux, resultats: donnees.resultats }))
  const [nomJeu, setNomJeu] = useSaisie('nomJeu', '')
  const [ajout, setAjout] = useState(false)
  const [jour, setJour] = useSaisie('jour', jourLocal(resultat ? new Date(resultat.joue_le) : undefined))
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }

  // Les jeux du groupe, celui choisi, et quelques idées ; « Autre jeu » montre tout le reste.
  const nosJeux = jeux.filter((j) => !j.idee)
  const visibles = s.jeuId === AUTRE ? jeux : [...nosJeux, ...jeux.filter((j) => j.idee && j.id === s.jeuId)]
  const joueurs = saison ? joueursAvec(groupe, moi.id, saison.joueurs).filter((j) => saison.joueurs.includes(j.id)) : joueursActifs(groupe, moi.id)
  const nom = nommer(groupe, moi.id)
  const jeu = jeux.find((j) => j.id === s.jeuId)
  const temps = enTemps(jeu)
  const equipes = [s.a, s.b]
  const eloDe = (id) => Number(donnees.elo.find((e) => e.joueur_id === id && e.discipline_id === s.jeuId)?.valeur ?? ELO_DEPART)
  const valide = !erreurSaisie({ equipes, gagnant: s.nul ? 'egalite' : 0 })
  const points = !s.ordre && valide && Math.abs(variationsElo(equipes.map((e, i) => ({ moy: moyenne(e.map(eloDe)), rang: s.nul ? 1 : i + 1 })))[0])

  function choisirJeu(id) {
    const j = jeux.find((x) => x.id === id)
    maj({ jeuId: id, scores: [String(j?.score_victoire ?? ''), ''], ordre: j ? chacunPourSoi(j, donnees.resultats) : false })
  }
  const saisir = temps ? tempsTape : (t) => chiffres(t)
  const basculer = (camp) => (id) => maj({ [camp]: s[camp].includes(id) ? s[camp].filter((x) => x !== id) : [...s[camp], id] })

  async function enregistrer() {
    const msg = (s.ordre ? erreurPlaces(s.places) : erreurSaisie({ equipes, gagnant: s.nul ? 'egalite' : 0 })) ?? erreurJour(jour)
    if (msg) return setErreur(msg)
    const lire = temps ? lireTemps : Number
    const illisible = temps && (s.ordre ? s.places.map((p) => p.temps) : s.nul ? [] : s.scores).some((x) => x && !lireTemps(x))
    if (illisible) return setErreur('Un des temps n’existe pas : pas plus de 59 secondes.')
    const scores = s.nul ? [] : s.scores.map((x) => (x === '' ? null : lire(x)))
    const camps = s.ordre ? campsDepuisPlaces(temps ? s.places.map((p) => ({ ...p, score: p.temps ? lireTemps(p.temps) : null })) : s.places) : construireCamps({ equipes, gagnant: s.nul ? 'egalite' : 0, scores })
    if (temps && tempsMelanges(camps)) return setErreur('Quelqu’un a un meilleur temps que celui classé devant lui.')
    if (!temps && scores[0] !== null && scores[1] !== null && scores[1] > scores[0]) return setErreur('Le score des gagnants est plus petit que celui des perdants.')
    setOccupe(true)
    const { id: jeuId, message } = await jeuEnBase(groupe, jeu ?? { nom: nomJeu, idee: true })
    if (message) { setOccupe(false); return setErreur(message) }
    const { data: id, erreur: err } = await (resultat ? corrigerResultat(resultat.id, camps, jeuId, dateCorrigee(jour, resultat.joue_le)) : saison ? finirSaisonJeu(saison.id, { camps, joueLe: dateChoisie(jour) }) : saisirResultat(groupe.id, jeuId, camps, dateChoisie(jour)))
    setOccupe(false)
    if (err) return setErreur(messageErreur(err))
    oublier()
    recharger()
    allerA('bravo', bravoMatch({ resultatId: resultat?.id ?? id, camps, temps, jeu: jeu?.nom ?? nomJeu.trim(), jeuId, groupe, moiId: moi.id, revanche: resultat || saison ? undefined : revancheDe(jeuId, camps) }))
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{resultat ? 'Corriger' : saison ? 'Classement final' : 'On a joué'}</PageTitle>
      {saison ? <p className="discret">{jeu.nom} {saison.nom}. Ce classement compte comme un match, et le champion entre au palmarès.</p> : <Question titre="À quoi ?">
        <Choix libelle="Jeu" options={[...visibles, { id: AUTRE, nom: 'Autre jeu' }]} valeur={s.jeuId} onChange={choisirJeu} />
        {s.jeuId === AUTRE && <Field libelle="Ou écris son nom" maxLength={30} value={nomJeu} placeholder="Perudo, échecs, palet…" onChange={(e) => { setErreur(null); setNomJeu(e.target.value) }} />}
      </Question>}

      {s.ordre ? (
        <OrdreArrivee joueurs={joueurs} places={s.places} temps={temps} onChange={(places) => maj({ places })} />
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
              <Field libelle={temps ? 'Temps gagnant' : 'Score gagnant'} inputMode="numeric" placeholder="facultatif" value={s.scores[0]} onChange={(e) => maj({ scores: [saisir(e.target.value), s.scores[1]] })} />
              <Field libelle={temps ? 'Temps perdant' : 'Score perdant'} inputMode="numeric" placeholder="facultatif" value={s.scores[1]} onChange={(e) => maj({ scores: [s.scores[0], saisir(e.target.value)] })} />
            </div>
          )}
        </>
      )}

      {!saison && <div className="rangee rangee--serree">
        <Btn onClick={() => maj({ ordre: !s.ordre })}>{s.ordre ? 'Par équipes' : 'Chacun pour soi'}</Btn>
        <Btn onClick={() => setAjout(!ajout)} aria-expanded={ajout}>Il manque quelqu’un</Btn>
        {!s.ordre && <Btn onClick={() => maj({ nul: !s.nul })}>{s.nul ? 'Quelqu’un a gagné' : 'Égalité'}</Btn>}
      </div>}
      {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      <Field libelle="C’était quand ?" type="date" max={jourLocal()} value={jour} onChange={(e) => { setErreur(null); setJour(e.target.value) }} />
      {!s.nul && points > 0.5 && <p className="discret">Cette victoire vaut {Math.round(points)} point{Math.round(points) > 1 ? 's' : ''} : {texteDelta(points)} pour {enumerer(s.a.map(nom))}, {texteDelta(-points)} pour {enumerer(s.b.map(nom))}.</p>}
      {resultat && !resultat.auto && resultat.statut === 'confirme' && <p className="discret">Après correction, un adversaire devra confirmer à nouveau.</p>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </div>
  )
}
