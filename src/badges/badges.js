// Les badges d'une personne : ce qu'elle a fait, en paliers. Tout se recalcule depuis les matchs et les marques, rien n'est enregistré. Pur et testé.
import { mesMatchs } from '../moi/bilan.js'
import { cleNom } from '../records/catalogue.js'
import { jourLocal } from '../noyau/temps.js'

/** quoi : ce qu'on compte, au singulier puis au pluriel. */
export const BADGES = [
  { id: 'partant', nom: 'Toujours partant', paliers: [1, 10, 50, 200], quoi: ['match joué', 'matchs joués'] },
  { id: 'gagnant', nom: 'Ça gagne', paliers: [1, 10, 50, 100], quoi: ['victoire', 'victoires'] },
  { id: 'feu', nom: 'En feu', paliers: [3, 5, 10], quoi: ['victoire d’affilée', 'victoires d’affilée'] },
  { id: 'revanche', nom: 'Revanchard', paliers: [1, 5, 20], quoi: ['revanche prise sur qui venait de gagner', 'revanches prises sur qui venait de gagner'] },
  { id: 'bourreau', nom: 'Bourreau', paliers: [5, 15, 40], quoi: ['victoire contre la même personne', 'victoires contre la même personne'] },
  { id: 'curieux', nom: 'Touche-à-tout', paliers: [3, 10, 20], quoi: ['jeu différent', 'jeux différents'] },
  { id: 'journee', nom: 'Grosse journée', paliers: [5, 10, 20], quoi: ['match dans la même journée', 'matchs dans la même journée'] },
  { id: 'nuit', nom: 'Couche-tard', paliers: [1, 5, 15], quoi: ['match entre minuit et 5 h', 'matchs entre minuit et 5 h'] },
  { id: 'records', nom: 'Polyvalent', paliers: [1, 5, 15], quoi: ['record perso', 'records perso'] },
  { id: 'progres', nom: 'Toujours mieux', paliers: [1, 5, 20], quoi: ['record perso amélioré', 'records perso améliorés'] },
  { id: 'photo', nom: 'Photo à l’appui', paliers: [1, 10, 30], quoi: ['marque avec photo', 'marques avec photo'] },
  { id: 'max', nom: 'One hundred and eighty', paliers: [1, 5, 20], quoi: ['180 aux fléchettes', '180 aux fléchettes'] },
  { id: 'titres', nom: 'Champion du monde', paliers: [1, 3, 5], quoi: ['titre tenu en ce moment dans ce groupe', 'titres tenus en ce moment dans ce groupe'] },
  { id: 'saisons', nom: 'Roi de la saison', paliers: [1, 3, 5], quoi: ['saison gagnée dans ce groupe', 'saisons gagnées dans ce groupe'] },
  { id: 'olympien', nom: 'Olympien', paliers: [1, 2, 4], quoi: ['olympiade gagnée dans ce groupe', 'olympiades gagnées dans ce groupe'] },
  { id: 'perdant', nom: 'Bon perdant', paliers: [3, 5, 10], quoi: ['défaite d’affilée', 'défaites d’affilée'] },
  { id: 'lanterne', nom: 'Lanterne rouge', paliers: [1, 5, 15], quoi: ['dernière place à quatre ou plus', 'dernières places à quatre ou plus'] },
]
const HEURE_FIN_NUIT = 5
const FOULE = 4

const plusLongue = (liste, test) => liste.reduce(({ haut, suite }, x) => { const s = test(x) ? suite + 1 : 0; return { haut: Math.max(haut, s), suite: s } }, { haut: 0, suite: 0 }).haut
const compter = (cles) => { const n = new Map(); for (const c of cles) n.set(c, (n.get(c) ?? 0) + 1); return Math.max(0, ...n.values()) }

/** Combien de fois on a battu quelqu'un qui nous avait battu la fois d'avant. */
function revanches(matchs) {
  const perdu = new Map()
  let nb = 0
  for (const { rivaux } of matchs) for (const { cle, battu } of rivaux) { if (battu && perdu.get(cle)) nb += 1; perdu.set(cle, !battu) }
  return nb
}

/**
 * La valeur de chaque badge. joueurs, disciplines, resultats, estSoi : comme pour chiffres() (moi/bilan.js) ; persos : recordsPerso() ; histo : historiqueFlechettes() ou null ;
 * groupe : { titres, saisons, olympiades }, ce qui a été gagné dans le groupe ouvert.
 */
export function valeurs({ joueurs, disciplines, resultats, estSoi, persos, histo, groupe }) {
  const matchs = mesMatchs({ joueurs, resultats, estSoi })
  const perdu = ({ camps, mien, gagne }) => !gagne && camps.some((c) => c.rang < mien.rang)
  return {
    partant: matchs.length,
    gagnant: matchs.filter((m) => m.gagne).length,
    feu: plusLongue(matchs, (m) => m.gagne),
    revanche: revanches(matchs),
    bourreau: compter(matchs.flatMap((m) => (m.gagne ? m.rivaux.map((x) => x.cle) : []))),
    curieux: new Set(matchs.map(({ r }) => cleNom(disciplines.find((d) => d.id === r.discipline_id)?.nom)).filter(Boolean)).size,
    journee: compter(matchs.map(({ r }) => jourLocal(new Date(r.joue_le)))),
    nuit: matchs.filter(({ r }) => new Date(r.joue_le).getHours() < HEURE_FIN_NUIT).length,
    records: persos.length,
    progres: persos.reduce((s, p) => s + p.progression.length - 1, 0),
    photo: persos.reduce((s, p) => s + p.essais.filter((e) => e.preuve_chemin).length, 0),
    max: histo?.max ?? 0,
    ...groupe,
    olympien: groupe.olympiades,
    perdant: plusLongue(matchs, perdu),
    lanterne: matchs.filter((m) => m.camps.length >= FOULE && perdu(m) && m.mien.rang === Math.max(...m.camps.map((c) => c.rang))).length,
  }
}

/** Le mur : [{ id, nom, niveau, sur, valeur, texte, suite }], les plus avancés d'abord. niveau 0 : pas encore gagné. suite : ce qu'il faut pour le palier d'après, ou null au dernier. */
export function murBadges(v) {
  return BADGES.map(({ id, nom, paliers, quoi }) => {
    const valeur = v[id]
    const dire = (n) => `${n} ${quoi[n > 1 ? 1 : 0]}`
    const niveau = paliers.filter((p) => valeur >= p).length
    return { id, nom, niveau, sur: paliers.length, valeur, texte: valeur ? dire(valeur) : 'Rien pour l’instant', suite: niveau < paliers.length ? dire(paliers[niveau]) : null }
  }).sort((a, b) => b.niveau / b.sur - a.niveau / a.sur || b.niveau - a.niveau)
}
