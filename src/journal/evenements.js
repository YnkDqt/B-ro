// Le journal du groupe : tout ce qui s'est passé, avec un titre qui chambre. Pur et testé.
import { phraseAnnuel } from '../annee/regles.js'
import { enumerer, majuscule, nommer } from '../groupes/joueurs.js'
import { enTemps } from '../jeux/catalogue.js'
import { dateCourte, titreJour } from '../noyau/temps.js'
import { etatOlympiade, periode, premiers } from '../olympiades/calcul.js'
import { phraseObjectif } from '../objectifs/regles.js'
import { defisAMontrer, libelleDefi, titreDefi } from '../paris/regles.js'
import { quand, vainqueurs } from '../pronos/calcul.js'
import { phraseAnnonce } from '../records/annonces.js'
import { cleNom } from '../records/catalogue.js'
import { cotesDe } from '../resultats/phrases.js'
import { campsDe } from '../resultats/regles.js'
import { enCours } from '../saisons/calcul.js'
import { etatTournoi } from '../tournois/tableau.js'

export const FILTRES = [
  { id: 'tout', nom: 'Tout' }, { id: 'match', nom: 'Matchs' }, { id: 'marque', nom: 'Records' }, { id: 'annuel', nom: 'Objectifs' }, { id: 'defi', nom: 'Défis et paris' }, { id: 'vie', nom: 'La vie du groupe' },
]

/** Vrai si chaque mot cherché est dans la nouvelle : jeu, joueurs, titre ou texte. */
export const correspond = (e, texte) => { const dans = cleNom(`${e.titre} ${e.texte ?? ''} ${e.mots ?? ''}`); return cleNom(texte).split(/\s+/).every((m) => dans.includes(m)) }

const memes = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

/** Course gagnée avec dix secondes d'avance au plus. */
function auSprint(resultat) {
  const [un, deux] = campsDe(resultat).filter((c) => c.score !== null).map((c) => c.score).sort((x, y) => x - y)
  return deux - un <= 10
}

/** Titre d'un match. avant : matchs confirmés plus anciens, du plus récent au plus ancien. temps : une course. */
export function titreMatch(resultat, avant, nom, temps = false) {
  const { nul, a, b } = cotesDe(resultat)
  if (nul) return 'Personne ne lâche rien'
  const gagnants = enumerer(a.joueurs.map(nom))
  let serie = 1
  for (const r of avant) {
    const c = cotesDe(r)
    if (![...c.a.joueurs, ...c.b.joueurs].some((j) => a.joueurs.includes(j))) continue
    if (c.nul || !memes(c.a.joueurs, a.joueurs)) break
    serie += 1
  }
  if (serie >= 3) return `${serie} victoires d’affilée pour ${gagnants}`
  const face = avant.map(cotesDe).find((c) => [c.a, c.b].some((x) => memes(x.joueurs, a.joueurs)) && [c.a, c.b].some((x) => memes(x.joueurs, b.joueurs)))
  if (face && !face.nul && memes(face.b.joueurs, a.joueurs)) return `Revanche prise pour ${gagnants}`
  if (temps && auSprint(resultat)) return `Au sprint pour ${gagnants}`
  if (resultat.camps.length > 2) return `Tout le monde derrière ${gagnants}`
  if (!temps && a.score >= 5 && b.score !== null) {
    if (b.score === 0) return `Zéro pointé pour ${enumerer(b.joueurs.map(nom))}`
    if (a.score - b.score === 1) return 'À un point près'
    if (b.score <= a.score / 2) return `Balade de santé pour ${gagnants}`
  }
  return `Un de plus pour ${gagnants}`
}

/** Événements du groupe, du plus récent au plus ancien : { id, genre, date, titre, element ou texte, mots, joueurId, vers, voir }. voir : { genre, id } du match ou de la marque à ouvrir. mots : jeu et vrais noms, pour la recherche. */
export function evenements({ groupe, donnees, moiId }) {
  const nom = nommer(groupe, moiId)
  const joueurDuUser = (uid) => groupe.joueurs.find((j) => j.user_id === uid)?.id
  const mots = (disciplineId, ids) => [discipline(disciplineId)?.nom, ...ids.map(nommer(groupe))].join(' ')
  const discipline = (id) => groupe.disciplines.find((d) => d.id === id)
  const confirmes = donnees.resultats.filter((r) => r.statut === 'confirme').sort((x, y) => (x.joue_le < y.joue_le ? 1 : -1))
  const tous = [
    ...donnees.resultats.map((r) => ({ id: r.id, genre: 'match', date: r.joue_le, element: r, mots: mots(r.discipline_id, r.camps.flatMap((c) => c.camp_joueurs.map((j) => j.joueur_id))), titre: titreMatch(r, confirmes.filter((x) => x.joue_le < r.joue_le), nom, enTemps(discipline(r.discipline_id))) })),
    ...donnees.performances.filter((p) => !p.perso).map((p) => ({
      id: p.id, genre: 'marque', date: p.saisi_le, element: p, mots: mots(p.discipline_id, [p.joueur_id]),
      titre: donnees.historique.some((h) => h.id === p.id) ? `Record pour ${nom(p.joueur_id)}` : p.statut === 'en_attente' ? `Nouvelle marque pour ${nom(p.joueur_id)}` : `Bien essayé, ${nom(p.joueur_id)}`,
    })),
    ...donnees.atteints.map((a) => {
      const o = donnees.objectifs.find((x) => x.id === a.objectif_id)
      const d = o && discipline(o.discipline_id)
      return d && { id: `${a.objectif_id}-${a.joueur_id}`, genre: 'marque', date: a.realise_le, titre: `Objectif réussi pour ${nom(a.joueur_id)}`, texte: `${phraseObjectif(o, d)}, +${a.points} points`, joueurId: a.joueur_id, vers: ['fiche', { id: d.id }] }
    }),
    ...donnees.tournois.flatMap((t) => {
      const etat = etatTournoi(t)
      const jeu = discipline(t.discipline_id)?.nom
      const gagnants = etat.champions?.flatMap((i) => t.camps[i])
      const base = { genre: 'match', mots: mots(t.discipline_id, t.camps.flat()), vers: ['tableau', { id: t.id }] }
      return [
        { ...base, id: `tournoi-${t.id}`, date: t.cree_le, joueurId: joueurDuUser(t.cree_par), titre: `Tournoi lancé : ${jeu}`, texte: `${t.camps.length} ${t.camps.some((c) => c.length > 1) ? 'équipes' : 'joueurs'}, ${etat.total} matchs.` },
        gagnants && { ...base, id: `tournoi-fini-${t.id}`, date: etat.dernier, joueurId: gagnants[0], titre: `Tournoi gagné pour ${enumerer(gagnants.map(nom))}`, texte: `${jeu}, ${etat.total} matchs.` },
      ]
    }),
    ...donnees.olympiades.flatMap((o) => {
      const tete = premiers(etatOlympiade(o).individuel).map((l) => l.joueur)
      const base = { genre: 'vie', mots: [o.nom, 'olympiades', ...o.participants.map(nommer(groupe))].join(' '), vers: ['programme', { id: o.id }] }
      return [
        { ...base, id: `olympiade-${o.id}`, date: o.cree_le, joueurId: joueurDuUser(o.cree_par), titre: `Olympiades : ${o.nom}`, texte: `${periode(o)}, ${o.participants.length} participants.` },
        o.close_le && tete.length > 0 && { ...base, id: `olympiade-finie-${o.id}`, date: o.close_le, joueurId: tete[0], titre: `${o.nom} : ${enumerer(tete.map(nom))} en haut du podium`, texte: `${o.epreuves.length} épreuves.` },
      ]
    }),
    // Un concours qui compte au classement est déjà raconté par son match, ou par son olympiade.
    ...donnees.concours.filter((c) => c.statut === 'fini' && !c.resultat_id && !c.epreuve_id).map((c) => ({
      genre: 'vie', id: `concours-${c.id}`, date: c.fini_le, joueurId: joueurDuUser(c.anime_par), mots: [c.nom, 'concours', ...c.camps.flatMap((k) => k.joueurs).map(nommer(groupe))].join(' '),
      titre: `Concours : ${c.nom}`, texte: 'Le podium et toutes les réponses.', vers: ['concours', { id: c.id }],
    })),
    ...donnees.pronos.filter((s) => s.limite).flatMap((s) => {
      const gagnants = vainqueurs(s)
      const base = { genre: 'vie', mots: [s.nom, 'pronos foot', ...s.joueurs.map(nommer(groupe))].join(' '), vers: ['saisonPronos', { id: s.id }] }
      return [
        { ...base, id: `pronos-${s.id}`, date: s.cree_le, joueurId: joueurDuUser(s.cree_par), titre: `Pronos foot ${s.nom}`, texte: `${s.joueurs.length} joueurs, à remplir jusqu’au ${quand(s.limite)}.` },
        gagnants.length > 0 && { ...base, id: `pronos-finis-${s.id}`, date: s.fini_le, joueurId: gagnants[0], titre: `Pronos foot ${s.nom} : ${enumerer(gagnants.map(nom))} en haut`, texte: 'Le palmarès est à jour.' },
      ]
    }),
    ...donnees.saisons.filter(enCours).map((s) => {
      const jeu = discipline(s.discipline_id)?.nom ?? 'Jeu'
      return { id: `saison-${s.id}`, genre: 'vie', date: s.cree_le, joueurId: joueurDuUser(s.cree_par), mots: mots(s.discipline_id, s.joueurs), titre: `C’est parti : ${jeu} ${s.nom}`, texte: `${s.joueurs.length} joueurs.`, vers: ['jeu', { id: s.discipline_id }] }
    }),
    ...donnees.annonces.flatMap((a) => {
      const base = { genre: 'marque', joueurId: a.joueur_id, mots: mots(a.discipline_id, [a.joueur_id]), vers: ['fiche', { id: a.discipline_id }] }
      const dire = (quoi, date) => ({ ...base, id: `annonce-${a.id}-${quoi}`, date, ...phraseAnnonce(a, { record: discipline(a.discipline_id), nom, moiId, quoi }) })
      return [dire('en_cours', a.cree_le), a.etat === 'tenue' && dire('tenue', a.tenue_le), a.etat === 'ratee' && dire('ratee', a.limite)]
    }),
    ...donnees.annuels.filter((o) => o.groupes.includes(groupe.id) && joueurDuUser(o.user_id)).flatMap((o) => {
      const joueurId = joueurDuUser(o.user_id)
      const base = { genre: 'annuel', joueurId, texte: phraseAnnuel(o), vers: ['annee', { annee: o.annee }] }
      return [
        { ...base, id: `annuel-${o.id}`, date: o.cree_le, titre: joueurId === moiId ? `Tu t’engages pour ${o.annee}` : `${nom(joueurId)} s’engage pour ${o.annee}` },
        o.atteint_le && { ...base, id: `tenu-${o.id}`, date: o.atteint_le, titre: `Objectif ${o.annee} tenu pour ${nom(joueurId)}` },
      ]
    }),
    ...defisAMontrer(donnees.defis, moiId).map(({ defi: d, lot }) => ({ id: d.id, genre: 'defi', date: d.cree_le, titre: lot ? `${d.auteur_id === moiId ? 'Tu défies' : `${nom(d.auteur_id)} défie`} toute la bande` : titreDefi(d, moiId, nom), texte: `${discipline(d.discipline_id)?.nom ?? 'Défi'}. ${lot ? 'Chacun répond pour soi' : libelleDefi(d, moiId, nom)}.`, joueurId: d.auteur_id, vers: ['paris'] })),
    ...donnees.paris.map((p) => ({
      id: p.id, genre: 'defi', date: p.cree_le, titre: p.question, joueurId: joueurDuUser(p.cree_par), vers: ['paris'],
      texte: `${p.entre ? `${majuscule(enumerer(p.entre.map(nom)))}. ` : ''}${p.statut === 'resolu' ? `Pari terminé : ${p.options[p.gagnante - 1]}.` : p.verdict_le > p.ferme_le ? `Verdict le ${dateCourte(p.verdict_le)}.` : 'Les paris sont ouverts.'}`,
    })),
    ...donnees.mots.filter((m) => !m.objectif_id).map((m) => {
      const [genre, sujet] = m.resultat_id ? ['match', donnees.resultats.find((r) => r.id === m.resultat_id)] : ['marque', donnees.performances.find((p) => p.id === m.performance_id)]
      const auteur = joueurDuUser(m.auteur)
      return sujet && auteur && { id: `mot-${m.id}`, genre, date: m.cree_le, joueurId: auteur, mots: mots(sujet.discipline_id, [auteur]), titre: auteur === moiId ? 'Tu chambres' : `${nom(auteur)} chambre`, texte: `«\u00a0${m.texte}\u00a0» (${discipline(sujet.discipline_id)?.nom ?? 'match'})`, voir: { genre, id: sujet.id } }
    }),
    ...donnees.mots.filter((m) => m.objectif_id).map((m) => {
      const o = donnees.annuels.find((x) => x.id === m.objectif_id)
      const [auteur, cible] = [joueurDuUser(m.auteur), o && joueurDuUser(o.user_id)]
      return cible && { id: `mot-${m.id}`, genre: 'annuel', date: m.cree_le, joueurId: auteur, titre: `Un mot de ${nom(auteur)} pour ${nom(cible)}`, texte: `« ${m.texte} » (${o.nom})`, vers: ['annee', { annee: o.annee }] }
    }),
    donnees.soiree && { id: donnees.soiree.id, genre: 'vie', date: donnees.soiree.debut, titre: donnees.soiree.nom, texte: donnees.soiree.fin ? 'Soirée terminée.' : 'Soirée en cours.' },
    ...groupe.membres.filter((m) => m.statut === 'actif').map((m) => {
      const id = joueurDuUser(m.user_id)
      const moi = id === moiId
      return { id: `membre-${m.user_id}`, genre: 'vie', date: m.rejoint_le, joueurId: id, vers: moi ? undefined : ['pote', { id }], titre: moi ? 'Te voilà dans la bande' : `${nom(id)} est dans la bande`, texte: 'Les choses sérieuses commencent.' }
    }),
  ]
  return tous.filter(Boolean).sort((x, y) => (new Date(x.date) < new Date(y.date) ? 1 : -1))
}

/** Les journaux de plusieurs groupes en un. listes : [{ groupe, liste, app }], app absent pour le groupe courant. Un objectif partagé dans deux groupes n'apparaît qu'une fois. */
export function reunir(listes) {
  const vus = new Set()
  return listes.flatMap(({ groupe, liste, app }) => liste.filter((e) => {
    if (e.genre !== 'annuel') return true
    if (vus.has(e.id)) return false
    vus.add(e.id)
    return true
  }).map((e) => ({ ...e, cle: `${groupe.id}-${e.id}`, app, groupe: groupe.nom }))).sort((x, y) => (new Date(x.date) < new Date(y.date) ? 1 : -1))
}

/** Regroupe par jour, dans l'ordre : [{ jour, liste }]. */
export function parJour(liste, maintenant = new Date()) {
  const jours = []
  for (const e of liste) {
    const jour = titreJour(e.date, maintenant)
    if (jours.at(-1)?.jour !== jour) jours.push({ jour, liste: [] })
    jours.at(-1).liste.push(e)
  }
  return jours
}
