// Ce qui a fait gagner chaque badge : les matchs, marques et trophées comptés, et quand chaque palier est tombé. Pur et testé.
import { enumerer } from '../groupes/joueurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { mesMatchs } from '../moi/bilan.js'
import { dateCourte, jourLocal, semaineDe } from '../noyau/temps.js'
import { cleNom, distanceDe } from '../records/catalogue.js'
import { afficherValeur, estTrail } from '../records/valeurs.js'
import { texteScore } from '../resultats/phrases.js'
import { texteRang } from '../resultats/places.js'
import { titresPris } from '../titres/titres.js'
import { etatTournoi } from '../tournois/tableau.js'

const HEURE_FIN_NUIT = 5
const FOULE = 4
const SERIE_NOIRE = 5
const MARATHON = 42 // km, d'une traite
const SCORE_FANNY = 5 // en dessous, finir à zéro n'a rien d'une fanny (1 à 0 aux fléchettes)

const parDate = (a, b) => new Date(a.le) - new Date(b.le)

/** Chaque chose ajoute n (1 par défaut) ; jalons : ce qu'on avait atteint, et quand. */
function cumuler(liste) {
  let total = 0
  const jalons = liste.map((x) => { total += x.n ?? 1; return { n: total, le: x.le } })
  return { nb: total, liste, jalons }
}

/** La plus longue suite de matchs qui passent le test. */
function suiteDe(matchs, test) {
  let [suite, belle, jalons] = [[], [], []]
  for (const m of matchs) {
    suite = test(m) ? [...suite, m.item] : []
    if (suite.length > belle.length) { belle = suite; jalons = [...jalons, { n: suite.length, le: m.item.le }] }
  }
  return { nb: belle.length, liste: belle, jalons }
}

/** Le paquet le plus gros. paires : [clé, chose], dans l'ordre → avec sa clé. */
function plusGros(paires) {
  const paquets = new Map()
  let gros = { nb: 0, liste: [], jalons: [], cle: null }
  for (const [cle, item] of paires) {
    const liste = [...(paquets.get(cle) ?? []), item]
    paquets.set(cle, liste)
    if (liste.length > gros.nb) gros = { nb: liste.length, liste, jalons: [...gros.jalons, { n: liste.length, le: item.le }], cle }
  }
  return gros
}

/** La plus longue suite de semaines avec un match : le premier de chacune. */
function semaines(matchs) {
  let [suite, belle, jalons, derniere] = [[], [], [], null]
  for (const { item } of matchs) {
    const s = semaineDe(new Date(item.le))
    if (s === derniere) continue
    suite = s - 1 === derniere ? [...suite, item] : [item]
    derniere = s
    if (suite.length > belle.length) { belle = suite; jalons = [...jalons, { n: suite.length, le: item.le }] }
  }
  return { nb: belle.length, liste: belle, jalons }
}

/** Les deux scores d'une victoire à deux camps, [le mien, l'autre] ; null s'ils manquent ou si ce sont des temps. */
function scoresGagnes({ camps, mien, gagne, jeu }) {
  const autre = camps.find((c) => c !== mien)
  return gagne && camps.length === 2 && !enTemps(jeu) && mien.score != null && autre.score != null ? [Number(mien.score), Number(autre.score)] : null
}

/** Une marque de course à pied : { trail, n }, n en km-effort pour un trail, en km sur route ; null si ce n'en est pas une, ou sans distance connue. */
function course(p, record) {
  const nom = cleNom(record.nom)
  if (!/^course/.test(cleNom(record.categorie)) && !/\b(trail|marathon|footing|running)\b/.test(nom)) return null
  const trail = estTrail(record) || /\btrail\b/.test(nom)
  const n = Number((estTrail(record) ? p.valeur : p.distance_km ?? distanceDe(record.nom)) ?? 0)
  return n ? { trail, n } : null
}

/** « Gagné 10 à 7 contre Momo », « 3e sur 5 ». */
function raconter({ camps, mien, gagne }, nom, temps) {
  if (camps.length > 2) return `${texteRang(mien.rang, camps.filter((c) => c.rang === mien.rang).length > 1)} sur ${camps.length}`
  const autre = camps.find((c) => c !== mien)
  const contre = `contre ${enumerer(autre.joueurs.map(nom))}`
  if (mien.rang === autre.rang) return `Égalité ${contre}`
  const score = gagne ? texteScore(mien.score, autre.score, temps) : texteScore(autre.score, mien.score, temps)
  return [gagne ? 'Gagné' : 'Perdu', score, contre].filter(Boolean).join(' ')
}

/**
 * { [badge]: { nb, liste, jalons, avec } }. nb : ce que le badge compte ; liste : [{ cle, le, titre, texte, n, match ou vers, groupeId }], de la plus ancienne à la plus récente ; jalons : [{ n, le }] ; avec : la personne visée, s'il y en a une.
 * joueurs, disciplines, resultats, estSoi : comme pour chiffres() (moi/bilan.js) ; persos : recordsPerso() ; histo : historiqueFlechettes() ou null ;
 * gestes : { paris, annonces, mots, concours, tournois } de la personne (chargerGestes) ; groupe : { titres, saisons, olympiades, objectifs, cartons, records }, ce qui a été gagné dans le groupe ouvert (gagnes.js).
 */
export function preuves({ joueurs, disciplines, resultats, estSoi, persos, histo, gestes, groupe }) {
  const parId = new Map(joueurs.map((j) => [j.id, j.nom]))
  const nom = (id) => parId.get(id) ?? 'Quelqu’un'
  const matchs = mesMatchs({ joueurs, resultats, estSoi }).map((m) => {
    const jeu = disciplines.find((d) => d.id === m.r.discipline_id)
    return { ...m, jeu, item: { cle: m.r.id, le: m.r.joue_le, titre: jeu?.nom ?? 'Match', texte: raconter(m, nom, enTemps(jeu)), match: m.r.id, groupeId: jeu?.groupe_id } }
  })
  const garder = (test) => cumuler(matchs.filter(test).map((m) => m.item))
  const perdu = ({ camps, mien, gagne }) => !gagne && camps.some((c) => c.rang < mien.rang)

  const revanches = []
  const vaincues = []
  const battuPar = new Map() // défaites de suite contre chacun
  for (const { rivaux, item } of matchs) {
    const n = rivaux.filter(({ cle, battu }) => battu && battuPar.get(cle)).length
    const noires = rivaux.filter(({ cle, battu }) => battu && battuPar.get(cle) >= SERIE_NOIRE)
    if (noires.length) vaincues.push({ ...item, n: noires.length, texte: `${item.texte}, après ${battuPar.get(noires[0].cle)} défaites de suite contre ${noires[0].nom}` })
    for (const { cle, battu } of rivaux) battuPar.set(cle, battu ? 0 : (battuPar.get(cle) ?? 0) + 1)
    if (n) revanches.push({ ...item, n })
  }
  const jeux = new Map()
  for (const { jeu, item } of matchs) if (jeu && !jeux.has(cleNom(jeu.nom))) jeux.set(cleNom(jeu.nom), item)

  const marque = (record, p, texte) => ({ cle: p.id, le: p.realise_le, titre: record.nom, texte: [afficherValeur(p.valeur, record), texte].filter(Boolean).join(', '), vers: ['fiche', { id: p.discipline_id }], groupeId: p.groupe_id })
  const marques = (choisir) => cumuler(persos.flatMap((p) => choisir(p).map(([perf, texte]) => marque(p.record, perf, texte))).sort(parDate))
  const bourreau = plusGros(matchs.flatMap((m) => (m.gagne ? m.rivaux.map((x) => [x.cle, m.item]) : [])))
  const victime = matchs.flatMap((m) => m.rivaux).findLast((x) => x.cle === bourreau.cle)?.nom
  const parMatch = new Map(matchs.map((m) => [m.item.cle, m.item]))
  const centQuatreVingts = (histo?.matchs ?? []).filter((m) => m.max > 0).map((m) => ({ ...parMatch.get(m.id), cle: m.id, le: m.le, n: m.max }))

  const jeuDe = (id) => disciplines.find((d) => d.id === id)
  const aMoi = (ids) => ids.some((id) => joueurs.some((j) => j.id === id && estSoi(j)))
  const pris = new Set(titresPris(resultats).filter((t) => aMoi(t.joueurs)).map((t) => t.id))
  const courses = new Map() // une marque apportée dans un autre groupe ne se court qu'une fois
  for (const p of persos) {
    for (const e of p.essais) {
      const c = course(e, p.record)
      const cle = [c?.n, e.valeur, e.realise_le.slice(0, 10)].join()
      if (c && !courses.has(cle)) courses.set(cle, { ...c, item: marque(p.record, e) })
    }
  }
  const courir = (test, compter = true) => cumuler([...courses.values()].filter(test).map((c) => (compter ? { ...c.item, n: c.n } : c.item)).sort(parDate))
  const sujets = new Map() // un match chambré dix fois compte une fois
  for (const m of [...gestes.mots].sort((a, b) => new Date(a.cree_le) - new Date(b.cree_le))) {
    const sujet = m.resultat_id ?? m.performance_id
    const jeu = jeuDe((m.resultats ?? m.performances)?.discipline_id)
    if (sujets.has(sujet) || !jeu) continue
    sujets.set(sujet, { cle: sujet, le: m.cree_le, titre: jeu.nom, texte: `« ${m.texte} »`, groupeId: m.groupe_id, ...(m.resultat_id ? { match: m.resultat_id } : { vers: ['fiche', { id: jeu.id }] }) })
  }
  const parisGagnes = gestes.paris.filter((p) => p.mises.some((m) => aMoi([m.joueur_id]) && m.choix === p.gagnante) && p.mises.some((m) => m.choix !== p.gagnante))
  const tournois = gestes.tournois.flatMap((t) => {
    const { champions, dernier } = etatTournoi({ ...t, resultats: t.resultats.filter((r) => r.statut === 'confirme') })
    const camp = (champions ?? []).map((i) => t.camps[i]).find(aMoi)
    if (!camp) return []
    const avec = camp.length > 1 ? `, avec ${enumerer(camp.filter((id) => !aMoi([id])).map(nom))}` : ''
    return [{ cle: t.id, le: dernier, titre: jeuDe(t.discipline_id)?.nom ?? 'Tournoi', texte: `${t.camps.length} ${t.camps.some((c) => c.length > 1) ? 'équipes' : 'joueurs'}${avec}`, vers: ['tableau', { id: t.id }], groupeId: t.groupe_id }]
  })

  return {
    partant: garder(() => true),
    gagnant: garder((m) => m.gagne),
    feu: suiteDe(matchs, (m) => m.gagne),
    revanche: cumuler(revanches),
    bourreau: { ...bourreau, avec: victime },
    curieux: cumuler([...jeux.values()]),
    journee: plusGros(matchs.map((m) => [jourLocal(new Date(m.r.joue_le)), m.item])),
    nuit: garder(({ r }) => new Date(r.joue_le).getHours() < HEURE_FIN_NUIT),
    records: marques((p) => [[p.progression[0]]]),
    progres: marques((p) => p.progression.slice(1).map((x, i) => [x, `au lieu de ${afficherValeur(p.progression[i].valeur, p.record)}`])),
    photo: marques((p) => p.essais.filter((e) => e.preuve_chemin).map((e) => [e])),
    max: cumuler(centQuatreVingts),
    titres: cumuler(groupe.titres),
    saisons: cumuler(groupe.saisons),
    olympien: cumuler(groupe.olympiades),
    perdant: suiteDe(matchs, perdu),
    lanterne: garder((m) => m.camps.length >= FOULE && perdu(m) && m.mien.rang === Math.max(...m.camps.map((c) => c.rang))),
    fil: garder((m) => { const s = scoresGagnes(m); return s && Math.min(...s) > 0 && Math.abs(s[0] - s[1]) === 1 }),
    fanny: garder((m) => { const s = scoresGagnes(m); return s && s[1] === 0 && s[0] >= SCORE_FANNY }),
    tombeur: garder((m) => pris.has(m.r.id)),
    bete: cumuler(vaincues),
    parole: cumuler(gestes.annonces.map((a) => ({ cle: a.id, le: a.tenue_le, titre: jeuDe(a.discipline_id)?.nom ?? 'Record', texte: `Annoncé le ${dateCourte(a.cree_le)}, fait`, vers: ['fiche', { id: a.discipline_id }], groupeId: a.groupe_id })).sort(parDate)),
    flambeur: cumuler(parisGagnes.map((p) => ({ cle: p.id, le: p.verdict_le, titre: p.question, texte: p.options[p.gagnante - 1], vers: ['paris', {}], groupeId: p.groupe_id })).sort(parDate)),
    gueule: cumuler([...sujets.values()]),
    fidele: semaines(matchs),
    marathonien: courir((c) => !c.trail && c.n >= MARATHON, false),
    bornes: courir((c) => !c.trail),
    traileur: courir((c) => c.trail),
    maitre: cumuler(gestes.concours.map((c) => ({ cle: c.id, le: c.fini_le, titre: c.nom, texte: null, vers: ['concours', { id: c.id }], groupeId: c.groupe_id })).sort(parDate)),
    mission: cumuler(groupe.objectifs),
    carton: cumuler(groupe.cartons),
    patron: cumuler(groupe.records),
    tournoi: cumuler(tournois.sort(parDate)),
  }
}
