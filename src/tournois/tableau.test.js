import { describe, expect, it } from 'vitest'
import { erreurTournoi, etatTournoi, nbMatchs, ordreTetes, prochain } from './tableau.js'

const gens = (n) => Array.from({ length: n }, (_, i) => [`j${i}`])
const res = (cle, [a, b], [ra, rb], scores = [null, null], statut = 'confirme') => ({
  id: cle, tournoi_match: cle, statut, joue_le: `2027-01-01T10:0${cle.at(-1)}:00`,
  camps: [a, b].map((j, i) => ({ numero: i + 1, rang: [ra, rb][i], score: scores[i], camp_joueurs: [].concat(j).map((id) => ({ joueur_id: id })) })),
})
/** Joue tout : le plus petit numéro gagne. */
function derouler(formule, n) {
  const t = { formule, camps: gens(n), resultats: [] }
  for (let i = 0; i < 100; i++) {
    const m = etatTournoi(t).aJouer[0]
    if (!m) break
    t.resultats.push(res(m.cle, [`j${m.a}`, `j${m.b}`], m.a < m.b ? [1, 2] : [2, 1]))
  }
  return { t, e: etatTournoi(t) }
}

describe('tournoi', () => {
  it('sépare les meilleurs dans le tableau', () => expect(ordreTetes(8)).toEqual([0, 7, 3, 4, 1, 6, 2, 5]))
  it('se joue jusqu’au bout, quelle que soit la taille', () => {
    for (const formule of ['arbre', 'championnat', 'finale']) {
      for (let n = 3; n <= (formule === 'arbre' ? 16 : 10); n++) {
        const { e, t } = derouler(formule, n)
        expect([e.champions, e.joues, e.total, t.resultats.length], `${formule} ${n}`).toEqual([[0], nbMatchs(formule, n), nbMatchs(formule, n), nbMatchs(formule, n)])
      }
    }
  })
  it('fait se rencontrer tout le monde une fois en championnat', () => {
    for (const n of [5, 6]) {
      const paires = etatTournoi({ formule: 'championnat', camps: gens(n), resultats: [] }).poule.map((m) => [m.a, m.b].sort().join())
      expect(new Set(paires).size).toBe((n * (n - 1)) / 2)
    }
  })
  it('donne un tour d’avance aux premiers quand le tableau n’est pas plein', () => {
    const e = etatTournoi({ formule: 'arbre', camps: gens(5), resultats: [] })
    expect(e.tours.map((t) => [t.nom, t.matchs.length])).toEqual([['Quarts de finale', 1], ['Demi-finales', 2], ['Finale', 1]])
    expect(e.aJouer.map((m) => [m.a, m.b])).toEqual([[3, 4], [1, 2]])
  })
  it('lit un résultat dans les deux sens, attend qu’une égalité du tableau soit rejouée', () => {
    const t = { formule: 'arbre', camps: gens(4), resultats: [res('a-0-0', ['j3', 'j0'], [1, 2], [10, 4], 'en_attente'), res('a-0-1', ['j1', 'j2'], [1, 1])] }
    const e = etatTournoi(t)
    expect(e.tours[0].matchs[0]).toMatchObject({ gagnant: 3, scores: [4, 10] })
    expect(e.tours[1].matchs[0]).toMatchObject({ a: 3, b: null })
    expect([e.aJouer.map((m) => m.cle), e.joues, e.champions]).toEqual([['a-0-1'], 1, null])
  })
  it('ignore un match contesté, ou qui n’oppose plus les bonnes personnes', () => {
    const e = etatTournoi({ formule: 'arbre', camps: gens(4), resultats: [res('a-0-0', ['j0', 'j3'], [1, 2], [null, null], 'conteste'), res('a-0-1', ['j1', 'j3'], [1, 2])] })
    expect(e.joues).toBe(0)
  })
  it('départage au championnat, et partage la première place quand tout est égal', () => {
    const t = { formule: 'championnat', camps: gens(3), resultats: [res('p-0-1', ['j1', 'j2'], [1, 2], [10, 5]), res('p-1-1', ['j2', 'j0'], [1, 2], [10, 5]), res('p-2-1', ['j0', 'j1'], [1, 2], [10, 5])] }
    const cles = etatTournoi({ ...t, resultats: [] }).poule
    t.resultats = cles.map((m) => { const [a, b] = (m.b - m.a + 3) % 3 === 1 ? [m.a, m.b] : [m.b, m.a]; return res(m.cle, [`j${a}`, `j${b}`], [1, 2], [10, 5]) })
    expect(etatTournoi(t).champions).toEqual([0, 1, 2])
    t.resultats[0].camps[0].score = 9
    expect(etatTournoi(t).champions).toHaveLength(1)
  })
  it('met mon match en avant, et refuse les mauvaises tailles', () => {
    const t = { formule: 'arbre', camps: gens(4), resultats: [] }
    expect(prochain(etatTournoi(t), t.camps, 'j2').cle).toBe('a-0-1')
    expect(prochain(etatTournoi(t), t.camps, 'x').cle).toBe('a-0-0')
    expect([erreurTournoi('arbre', gens(2)), erreurTournoi('championnat', gens(11)), erreurTournoi('arbre', gens(16))]).toEqual(['Il faut être au moins 3.', '10 au plus pour cette formule. Le tableau à élimination va jusqu’à 16.', null])
  })
})
