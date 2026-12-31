// Records du groupe et idées pour démarrer. Une idée n'existe en base qu'au premier usage. Pur et testé.
import { UNITE_TRAIL } from './valeurs.js'

export const CATEGORIE_LIBRE = 'Les nôtres'

const idee = (nom, categorie, unite, sens, suffixe = null) => ({ id: `idee:${nom}`, nom, categorie, unite, sens, suffixe, idee: true })
export const IDEES = [
  idee('5 km', 'Course à pied', 'temps', 'min'), idee('10 km', 'Course à pied', 'temps', 'min'),
  idee('Semi-marathon', 'Course à pied', 'temps', 'min'), idee('Marathon', 'Course à pied', 'temps', 'min'),
  idee('Trail le plus dur', 'Course à pied', 'points', 'max', UNITE_TRAIL),
  idee('Pompes d’affilée', 'Muscles', 'points', 'max'), idee('Tractions', 'Muscles', 'points', 'max'), idee('Gainage', 'Muscles', 'temps', 'max'),
  idee('Flipper', 'Jeux', 'points', 'max', 'pts'), idee('Tetris', 'Jeux', 'points', 'max', 'pts'),
  idee('Lancer de tong', 'Bêtises', 'points', 'max', 'm'), idee('Tranches de raclette', 'Bêtises', 'points', 'max'),
]

/** Les façons de mesurer un record maison. */
export const MESURES = [
  { id: 'court', nom: 'Un temps, le plus court gagne', unite: 'temps', sens: 'min' },
  { id: 'long', nom: 'Un temps, le plus long gagne', unite: 'temps', sens: 'max' },
  { id: 'haut', nom: 'Un nombre, le plus grand gagne', unite: 'points', sens: 'max' },
  { id: 'bas', nom: 'Un nombre, le plus petit gagne', unite: 'points', sens: 'min' },
  { id: 'trail', nom: 'Distance et dénivelé, le plus dur gagne', unite: 'points', sens: 'max', suffixe: UNITE_TRAIL },
]

/** Pour comparer deux noms : sans accents, sans majuscules, sans espaces autour. */
export const cleNom = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '\'').trim().toLowerCase()

/** Deux groupes parlent du même record s'il porte le même nom et se mesure pareil (même règle que avancement_objectif en base). */
export const cleRecord = (d) => [cleNom(d.nom), d.unite, d.sens, cleNom(d.suffixe)].join('|')

/** Records du groupe (non rangés), puis les idées ni prises ni cachées. */
export function catalogue({ disciplines, idees_cachees: cachees = [] }) {
  const pris = new Set([...disciplines.map((d) => d.nom), ...cachees].map(cleNom))
  return [
    ...disciplines.filter((d) => d.mode === 'performance' && !d.archivee).map((d) => ({ ...d, categorie: d.categorie ?? CATEGORIE_LIBRE })),
    ...IDEES.filter((i) => !pris.has(cleNom(i.nom))),
  ]
}

export const chercher = (records, texte) => records.filter((r) => cleNom(`${r.nom} ${r.categorie}`).includes(cleNom(texte)))
export const categories = (records) => [...new Set(records.map((r) => r.categorie))]
export const parCategorie = (records) => categories(records).map((nom) => ({ nom, records: records.filter((r) => r.categorie === nom) }))

/** Ce qu'il faut changer pour renommer une catégorie : les records du groupe (rangés compris) et les idées pas encore créées. */
export const contenuCategorie = (groupe, nom) => ({
  ids: groupe.disciplines.filter((d) => d.mode === 'performance' && (d.categorie ?? CATEGORIE_LIBRE) === nom).map((d) => d.id),
  idees: catalogue(groupe).filter((r) => r.idee && r.categorie === nom),
})

/** Message si ce record maison ne peut pas être créé, sinon null. */
export function erreurNouveau({ nom, categorie, suffixe }, disciplines) {
  const n = nom.trim()
  if (n.length < 2 || n.length > 30) return 'Donne-lui un nom de 2 à 30 caractères.'
  if (disciplines.some((d) => cleNom(d.nom) === cleNom(n))) return 'Ce nom est déjà pris dans votre groupe.'
  if (categorie.trim().length < 2 || categorie.trim().length > 30) return 'Choisis une catégorie (2 à 30 caractères).'
  if (suffixe.trim().length > 10) return 'L’unité fait 10 caractères au plus.'
  return null
}
