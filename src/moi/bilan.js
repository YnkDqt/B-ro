// Mes records perso et mes chiffres, tous groupes réunis. Pur et testé.
import { CATEGORIE_LIBRE, catalogue, cleNom, cleRecord, comparerRecords } from '../records/catalogue.js'
import { recordActuel } from '../records/regles.js'
import { afficherValeur, ecartEntre, memeMarque, passeDevant } from '../records/valeurs.js'
import { campsDe, vainqueurs } from '../resultats/regles.js'

/**
 * Ma meilleure marque pour chaque record, par famille puis par distance :
 * [{ cle, record, meilleure, photo, progression, essais, connus }]. progression : les marques qui ont amélioré la mienne, de la première à la meilleure ; essais : toutes, dans l'ordre.
 * photo : chemin d'une photo que j'ai prise pour la meilleure marque. connus : groupes où cette marque est déjà notée.
 * Une marque refusée par un groupe compte quand même ici : le refus ne vaut que pour le record du groupe.
 */
export function recordsPerso({ disciplines, performances, userId }) {
  const parCle = new Map()
  for (const p of performances) {
    const record = disciplines.find((d) => d.id === p.discipline_id)
    if (!record) continue
    const cle = cleRecord(record)
    if (!parCle.has(cle)) parCle.set(cle, { cle, record: { ...record, categorie: record.categorie ?? CATEGORIE_LIBRE }, perfs: [] })
    parCle.get(cle).perfs.push({ ...p, groupe_id: record.groupe_id })
  }
  return [...parCle.values()].map(({ cle, record, perfs }) => {
    const essais = perfs.sort((x, y) => new Date(x.realise_le) - new Date(y.realise_le))
    const progression = []
    for (const p of essais) {
      if (!progression.length || passeDevant(p, progression.at(-1), record.sens)) progression.push(p)
    }
    const meilleure = progression.at(-1)
    const memes = perfs.filter((p) => memeMarque(p, meilleure))
    const photo = memes.find((p) => p.preuve_chemin && p.preuve_par === userId)?.preuve_chemin ?? null
    return { cle, record, meilleure, photo, progression, essais, connus: memes.map((p) => p.groupe_id) }
  }).sort((x, y) => comparerRecords(x.record, y.record))
}

/** Le même record dans un groupe (ou une idée pas encore créée), sinon undefined. */
export const dansLeGroupe = (perso, groupe) => catalogue(groupe).find((r) => cleRecord(r) === perso.cle)

/** Le record d'un groupe où noter cette marque, à créer s'il le faut ; null si le groupe l'a retiré ou le mesure autrement. */
export function cibleDans(perso, groupe) {
  const pris = [...groupe.disciplines.map((d) => d.nom), ...(groupe.idees_cachees ?? [])].some((n) => cleNom(n) === cleNom(perso.record.nom))
  return dansLeGroupe(perso, groupe) ?? (pris ? null : { ...perso.record, idee: true })
}

/** Mes marques que ce groupe ne connaît pas encore : [{ ...perso, cible }], cible étant le record où les noter. */
export const aApporter = (persos, groupe) => persos.filter((p) => !p.connus.includes(groupe.id))
  .map((p) => ({ ...p, cible: cibleDans(p, groupe) })).filter((p) => p.cible)

/** Ma marque face à celle à battre : « Il te manque 33 s », « Même marque », « Tu fais mieux ». */
export function faceA(mienne, autre, record) {
  if (passeDevant(mienne, autre, record.sens)) return 'Tu fais mieux'
  const ecart = ecartEntre(mienne, autre, record)
  return ecart ? `Il te manque ${ecart}` : 'Même marque'
}

/** « Toi 22:48. Il te manque 33 s » sur un record tenu par un autre ; null si je le tiens ou si je n'ai pas de marque. */
export function monEcart(persos, record, actuel, moiId) {
  const mien = persos.find((p) => p.cle === cleRecord(record))
  return mien && actuel && actuel.joueur_id !== moiId ? `Toi ${afficherValeur(mien.meilleure.valeur, record)}. ${faceA(mien.meilleure, actuel, record)}` : null
}

/** Mes records et ceux d'un pote, côte à côte : [{ cle, record, moi, lui, devant, mot }] pour ceux qu'on a tous les deux. devant : 'moi', 'lui' ou null. */
export function coteACote(miens, siens) {
  return siens.flatMap((sien) => {
    const mien = miens.find((p) => p.cle === sien.cle)
    if (!mien) return []
    const [a, b, sens] = [mien.meilleure, sien.meilleure, sien.record.sens]
    const devant = passeDevant(a, b, sens) ? 'moi' : passeDevant(b, a, sens) ? 'lui' : null
    const ecart = ecartEntre(a, b, sien.record)
    return [{ cle: sien.cle, record: sien.record, moi: a, lui: b, devant, mot: !devant ? 'À égalité' : !ecart ? null : devant === 'moi' ? `Tu as ${ecart} d’avance` : `Il te manque ${ecart}` }]
  })
}

/** Où j'en suis face au record du groupe : « Record de Vacances », « À 1:20 de Léo », ou ce qui manque à ma marque pour prendre le record… nom : identifiant → nom. */
export function situation(perso, { groupe, historique, moiId, nom }) {
  const actuel = recordActuel(historique, dansLeGroupe(perso, groupe)?.id)
  const ici = perso.essais.find((p) => p.groupe_id === groupe.id && memeMarque(p, perso.meilleure))
  if (ici?.statut === 'conteste') return `Refusé dans ${groupe.nom}, compte pour toi`
  if (ici && (!actuel || passeDevant(ici, actuel, perso.record.sens))) {
    if (!ici.preuve_chemin) return `Il manque ta photo pour prendre le record de ${groupe.nom}`
    if (ici.statut === 'en_attente') return `Record de ${groupe.nom} : en attente d’un pote`
  }
  if (!actuel) return `Pas encore de record dans ${groupe.nom}`
  if (actuel.joueur_id === moiId && memeMarque(actuel, perso.meilleure)) return `Record de ${groupe.nom}`
  if (passeDevant(perso.meilleure, actuel, perso.record.sens)) return `Mieux que le record de ${groupe.nom}`
  const ecart = ecartEntre(perso.meilleure, actuel, perso.record)
  return ecart ? `À ${ecart} de ${nom(actuel.joueur_id)}` : `Même marque que ${nom(actuel.joueur_id)}`
}

const plusGrand = (liste, note) => liste.reduce((haut, x) => (note(x) > (haut ? note(haut) : 0) ? x : haut), null)

/**
 * Les matchs d'une personne, du plus ancien au plus récent : [{ r, camps, mien, gagne, rivaux }]. estSoi : joueur → vrai si c'est elle.
 * gagne : premier, même à plusieurs, avec quelqu'un derrière. rivaux : [{ cle, nom, battu }], ceux classés devant ou derrière elle, suivis d'un groupe à l'autre par leur compte, sinon par leur nom ; les anciens membres sont laissés de côté.
 */
export function mesMatchs({ joueurs, resultats, estSoi }) {
  const parId = new Map(joueurs.map((j) => [j.id, j]))
  return [...resultats].sort((x, y) => new Date(x.joue_le) - new Date(y.joue_le)).flatMap((r) => {
    const camps = campsDe(r)
    const mien = camps.find((c) => c.joueurs.some((id) => parId.has(id) && estSoi(parId.get(id))))
    if (!mien) return []
    const rivaux = camps.filter((c) => c !== mien && c.rang !== mien.rang).flatMap((c) => c.joueurs.map((id) => parId.get(id)).filter((j) => j?.user_id || j?.invite)
      .map((j) => ({ cle: j.user_id ?? cleNom(j.nom), nom: j.nom, battu: mien.rang < c.rang })))
    return [{ r, camps, mien, gagne: vainqueurs(camps).includes(mien), rivaux }]
  })
}

/**
 * Les matchs confirmés d'une personne. Voir mesMatchs. serie : meilleure suite de victoires.
 * jeu : { nom, nb } le plus joué ; victime et beteNoire : { nom, gagnes, perdus }.
 */
export function chiffres({ joueurs, disciplines, resultats, estSoi }) {
  const jeux = new Map()
  const rivaux = new Map()
  let [matchs, victoires, serie, suite] = [0, 0, 0, 0]
  for (const { r, gagne, rivaux: autres } of mesMatchs({ joueurs, resultats, estSoi })) {
    matchs += 1
    victoires += gagne ? 1 : 0
    suite = gagne ? suite + 1 : 0
    serie = Math.max(serie, suite)
    const nomJeu = disciplines.find((d) => d.id === r.discipline_id)?.nom
    if (nomJeu) {
      const jeu = jeux.get(cleNom(nomJeu)) ?? { nom: nomJeu, nb: 0 }
      jeu.nb += 1
      jeux.set(cleNom(nomJeu), jeu)
    }
    for (const { cle, nom, battu } of autres) {
      const rival = rivaux.get(cle) ?? { nom, gagnes: 0, perdus: 0 }
      rival[battu ? 'gagnes' : 'perdus'] += 1
      rivaux.set(cle, rival)
    }
  }
  const tous = [...rivaux.values()]
  return {
    matchs, victoires, serie, jeu: plusGrand([...jeux.values()], (j) => j.nb),
    victime: plusGrand(tous, (x) => x.gagnes - x.perdus), beteNoire: plusGrand(tous, (x) => x.perdus - x.gagnes),
  }
}
