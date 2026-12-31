// Mes records perso et mes chiffres, tous groupes réunis. Pur et testé.
import { catalogue, cleNom, cleRecord } from '../records/catalogue.js'
import { recordActuel } from '../records/regles.js'
import { afficherValeur, bat } from '../records/valeurs.js'
import { campsDe, vainqueur } from '../resultats/regles.js'

/**
 * Ma meilleure marque pour chaque record, la plus récente d'abord :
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
    if (!parCle.has(cle)) parCle.set(cle, { cle, record, perfs: [] })
    parCle.get(cle).perfs.push({ ...p, groupe_id: record.groupe_id })
  }
  return [...parCle.values()].map(({ cle, record, perfs }) => {
    const essais = perfs.sort((x, y) => new Date(x.realise_le) - new Date(y.realise_le))
    const progression = []
    for (const p of essais) {
      if (!progression.length || bat(p.valeur, progression.at(-1).valeur, record.sens)) progression.push(p)
    }
    const meilleure = progression.at(-1)
    const memes = perfs.filter((p) => Number(p.valeur) === Number(meilleure.valeur))
    const photo = memes.find((p) => p.preuve_chemin && p.preuve_par === userId)?.preuve_chemin ?? null
    return { cle, record, meilleure, photo, progression, essais, connus: memes.map((p) => p.groupe_id) }
  }).sort((x, y) => new Date(y.meilleure.realise_le) - new Date(x.meilleure.realise_le))
}

/** Le même record dans un groupe (ou une idée pas encore créée), sinon undefined. */
export const dansLeGroupe = (perso, groupe) => catalogue(groupe).find((r) => cleRecord(r) === perso.cle)

/** Mes marques que ce groupe ne connaît pas encore : [{ ...perso, cible }], cible étant le record où les noter. Un record retiré par le groupe n'est pas proposé. */
export function aApporter(persos, groupe) {
  const pris = new Set([...groupe.disciplines.map((d) => d.nom), ...(groupe.idees_cachees ?? [])].map(cleNom))
  return persos.filter((p) => !p.connus.includes(groupe.id))
    .map((p) => ({ ...p, cible: dansLeGroupe(p, groupe) ?? (pris.has(cleNom(p.record.nom)) ? null : { ...p.record, idee: true }) }))
    .filter((p) => p.cible)
}

/** Où j'en suis face au record du groupe : « Record de Vacances », « À 1:20 de Léo », ou ce qui manque à ma marque pour prendre le record… nom : identifiant → nom. */
export function situation(perso, { groupe, historique, moiId, nom }) {
  const actuel = recordActuel(historique, dansLeGroupe(perso, groupe)?.id)
  const ici = perso.essais.find((p) => p.groupe_id === groupe.id && Number(p.valeur) === Number(perso.meilleure.valeur))
  if (ici?.statut === 'conteste') return `Refusé dans ${groupe.nom}, compte pour toi`
  if (ici && (!actuel || bat(ici.valeur, actuel.valeur, perso.record.sens))) {
    if (!ici.preuve_chemin) return `Il manque ta photo pour prendre le record de ${groupe.nom}`
    if (ici.statut === 'en_attente') return `Un pote doit confirmer pour le record de ${groupe.nom}`
  }
  if (!actuel) return `Pas encore de record dans ${groupe.nom}`
  if (actuel.joueur_id === moiId && Number(actuel.valeur) === Number(perso.meilleure.valeur)) return `Record de ${groupe.nom}`
  if (bat(perso.meilleure.valeur, actuel.valeur, perso.record.sens)) return `Mieux que le record de ${groupe.nom}`
  const ecart = Math.round(Math.abs(perso.meilleure.valeur - actuel.valeur) * 1000) / 1000
  return ecart ? `À ${afficherValeur(ecart, perso.record)} de ${nom(actuel.joueur_id)}` : `Même marque que ${nom(actuel.joueur_id)}`
}

const plusGrand = (liste, note) => liste.reduce((haut, x) => (note(x) > (haut ? note(haut) : 0) ? x : haut), null)

/**
 * Les matchs confirmés d'une personne. estSoi : joueur → vrai si c'est elle. Gagner : être seul premier. serie : meilleure suite de victoires.
 * jeu : { nom, nb } le plus joué ; victime et beteNoire : { nom, gagnes, perdus }, une personne étant suivie d'un groupe à l'autre par son compte, sinon par son nom ; les anciens membres sont laissés de côté.
 */
export function chiffres({ joueurs, disciplines, resultats, estSoi }) {
  const parId = new Map(joueurs.map((j) => [j.id, j]))
  const jeux = new Map()
  const rivaux = new Map()
  let [matchs, victoires, serie, suite] = [0, 0, 0, 0]
  for (const r of [...resultats].sort((x, y) => new Date(x.joue_le) - new Date(y.joue_le))) {
    const camps = campsDe(r)
    const mien = camps.find((c) => c.joueurs.some((id) => parId.has(id) && estSoi(parId.get(id))))
    if (!mien) continue
    matchs += 1
    const gagne = vainqueur(camps) === mien
    victoires += gagne ? 1 : 0
    suite = gagne ? suite + 1 : 0
    serie = Math.max(serie, suite)
    const nomJeu = disciplines.find((d) => d.id === r.discipline_id)?.nom
    if (nomJeu) {
      const jeu = jeux.get(cleNom(nomJeu)) ?? { nom: nomJeu, nb: 0 }
      jeu.nb += 1
      jeux.set(cleNom(nomJeu), jeu)
    }
    for (const c of camps) {
      if (c === mien || c.rang === mien.rang) continue
      for (const j of c.joueurs.map((id) => parId.get(id)).filter((x) => x?.user_id || x?.invite)) {
        const cle = j.user_id ?? cleNom(j.nom)
        const rival = rivaux.get(cle) ?? { nom: j.nom, gagnes: 0, perdus: 0 }
        rival[mien.rang < c.rang ? 'gagnes' : 'perdus'] += 1
        rivaux.set(cle, rival)
      }
    }
  }
  const tous = [...rivaux.values()]
  return {
    matchs, victoires, serie, jeu: plusGrand([...jeux.values()], (j) => j.nb),
    victime: plusGrand(tous, (x) => x.gagnes - x.perdus), beteNoire: plusGrand(tous, (x) => x.perdus - x.gagnes),
  }
}
