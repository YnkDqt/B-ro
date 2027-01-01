// Le déroulé d'une partie finie, reconstruit depuis ses coups : un résumé par camp et un tableau, un camp par colonne. Pur et testé.
import { resumesCourse } from './course.js'
import { CIBLES, nomFleche } from './moteurs/flechettes.js'
import { etapes, rejouer } from './moteurs/index.js'
import { carreaux, CASES_YAMS, signes, totalYams } from './moteurs/lancers.js'

const s = (n) => (n > 1 ? 's' : '')
const moins = (n) => String(n).replace('-', '−')
const virgule = (n) => n.toFixed(1).replace('.', ',')
const points = (n) => `${n} point${s(n)}`

/** Colonnes de longueurs inégales → lignes [{ titre, cases }]. */
const enLignes = (colonnes, titre) => Array.from({ length: Math.max(0, ...colonnes.map((c) => c.length)) }, (_, i) => ({ titre: titre(i), cases: colonnes.map((c) => c[i] ?? null) }))
const vides = (partie) => partie.camps.map(() => [])

/** Tours d'une partie de fléchettes : [{ camp, volee, avant, apres }], avant étant l'état au début du tour. */
export function volees(partie) {
  const tours = []
  let debut = null
  for (const { coup, avant, apres } of etapes(partie)) {
    debut ??= avant
    if (coup.d && apres.volee.length > 0 && !apres.fini) continue
    tours.push({ camp: avant.tour, volee: coup.d ? [...avant.volee, coup.d] : coup.f ?? [], points: coup.p, avant: debut, apres })
    debut = null
  }
  // Partie arrêtée au milieu d'un tour : ce tour compte aussi.
  if (debut) { const fin = rejouer(partie); tours.push({ camp: fin.tour, volee: fin.volee, avant: debut, apres: fin }) }
  return tours
}

function x01(partie, etat) {
  const manches = [vides(partie)]
  const hauts = partie.camps.map(() => 0)
  for (const { camp, volee, points: dits, avant, apres } of volees(partie)) {
    const [a, b] = [avant.camps[camp], apres.camps[camp]]
    const marques = b.total - a.total
    const lances = dits ?? volee.reduce((t, [v, m]) => t + v * m, 0)
    const annulee = marques !== lances
    hauts[camp] = Math.max(hauts[camp], marques)
    manches.at(-1)[camp].push({ gros: annulee ? 'Trop' : String(marques), mot: `reste ${a.reste - marques}`, petit: volee.map(nomFleche).join(', ') })
    if (b.manches > a.manches && !apres.fini) manches.push(vides(partie))
  }
  const plusieurs = (partie.options.manches ?? 1) > 1
  return {
    resumes: etat.camps.map((c, i) => [
      !plusieurs && (etat.fini && c.reste === 0 ? `fini en ${c.fleches} fléchettes` : `restait ${c.reste}`),
      c.fleches > 0 && `moyenne ${virgule((c.total / c.fleches) * 3)}`, hauts[i] > 0 && `meilleur tour ${hauts[i]}`,
    ].filter(Boolean).join(', ')),
    lignes: manches.flatMap((m, n) => enLignes(m, (i) => (plusieurs ? `${n + 1}.${i + 1}` : String(i + 1)))),
  }
}

function cricket(partie, etat) {
  const colonnes = vides(partie)
  for (const { camp, volee, apres } of volees(partie)) colonnes[camp].push({ gros: volee.map(nomFleche).join(', '), mot: points(apres.camps[camp].points) })
  return {
    resumes: etat.camps.map((c) => { const n = CIBLES.filter((v) => c.marques[v] >= 3).length; return `${points(c.points)}, ${n} cible${s(n)} fermée${s(n)} sur ${CIBLES.length}` }),
    lignes: enLignes(colonnes, (i) => String(i + 1)),
  }
}

/** Ping-pong, babyfoot, tennis… : le score de chaque manche, celle en cours comprise. */
function sets(partie, etat) {
  const encours = partie.moteur === 'tennis' ? etat.jeux : etat.points
  const tous = etat.fini || encours.every((n) => n === 0) ? etat.sets : [...etat.sets, encours]
  return { resumes: null, lignes: tous.map((set, i) => ({ titre: String(i + 1), cases: set.map((n) => ({ gros: String(n) })) })) }
}

function manches(partie) {
  return {
    resumes: null,
    lignes: etapes(partie).map(({ apres }, i) => ({ titre: partie.options.lignes?.[i] ?? String(i + 1), cases: apres.lignes.at(-1).pts.map((n, k) => ({ gros: n > 0 ? `+${n}` : moins(n), mot: `total ${moins(apres.totaux[k])}` })) })),
  }
}

function molkky(partie) {
  const colonnes = vides(partie)
  for (const { coup, avant, apres } of etapes(partie)) colonnes[avant.tour].push({ gros: coup.q === 0 ? 'Raté' : String(coup.q), mot: `total ${apres.camps[avant.tour].points}` })
  return { resumes: null, lignes: enLignes(colonnes, (i) => String(i + 1)) }
}

const bowling = (_, etat) => ({ resumes: null, lignes: enLignes(etat.camps.map((c) => carreaux(c.boules).map((x) => ({ gros: signes(x), mot: x.cumul === null ? '' : `total ${x.cumul}` }))), (i) => String(i + 1)) })

const yams = (_, etat) => ({
  resumes: etat.camps.map((c) => { const { bonus } = totalYams(c); return [bonus > 0 && `bonus de ${bonus}`, c.primes > 0 && `${c.primes} yams en plus`].filter(Boolean).join(', ') }),
  lignes: CASES_YAMS.map((k) => ({ titre: k.nom, cases: etat.camps.map((c) => (c.cases[k.id] === undefined ? null : { gros: String(c.cases[k.id]) })) })),
})

const chrono = (partie, etat) => ({ resumes: resumesCourse(partie, etat), lignes: [] })

const LECTEURS = { x01, cricket, echanges: sets, tennis: sets, manches, molkky, bowling, yams, chrono }
const TITRES = { echanges: 'Manche', tennis: 'Set', manches: 'Manche', bowling: 'Carreau', yams: 'Case' }

/** { titre (première colonne), resumes (un texte par camp, ou null), lignes : [{ titre, cases : [{ gros, mot, petit } ou null] }] }. */
export function deroule(partie) {
  return { titre: TITRES[partie.moteur] ?? 'Tour', ...LECTEURS[partie.moteur](partie, rejouer(partie)) }
}

/** Rang du camp de la partie qui réunit ces joueurs, ou -1 (match corrigé depuis avec d'autres joueurs). */
export const campDe = (partie, joueurs) => partie.camps.findIndex((c) => c.length === joueurs.length && c.every((id) => joueurs.includes(id)))
