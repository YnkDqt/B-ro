// L'image à partager : 1080 × 1350, la couleur du gagnant, le logo en bas. Navigateur seulement.
import { adressePreuve } from '../noyau/base-records.js'
import { enLignes, tailleQuiTient } from './cartes.js'

const L = 1080
const H = 1350
const MARGE = 72
const PHOTO_H = 640

async function chargerPhoto(chemin) {
  const reponse = await fetch((await adressePreuve(chemin)).url)
  if (!reponse.ok) throw new Error('photo')
  return createImageBitmap(await reponse.blob())
}

/** carte : voir cartes.js. avecPhoto : la photo en haut, si elle existe ; échoue si elle ne se charge pas. → Blob JPEG. */
export async function dessinerCarte(carte, avecPhoto) {
  const styles = getComputedStyle(document.documentElement)
  const couleur = (nom) => styles.getPropertyValue(nom).trim()
  await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 40px "Barlow"')])
  const photo = avecPhoto && carte.photo ? await chargerPhoto(carte.photo) : null
  const canvas = document.createElement('canvas')
  canvas.width = L
  canvas.height = H
  const c = canvas.getContext('2d')
  const police = (taille, titre) => { c.font = titre ? `800 ${taille}px "Barlow Condensed"` : `700 ${taille}px "Barlow"` }
  const largeur = L - 2 * MARGE

  // Une bande par gagnant, penchée comme la barre du logo.
  const pas = L / carte.couleurs.length
  carte.couleurs.forEach((cle, i) => {
    c.fillStyle = couleur(`--j-${cle}`)
    c.beginPath()
    const [g, d] = [i ? i * pas : -400, i === carte.couleurs.length - 1 ? L + 400 : (i + 1) * pas]
    c.moveTo(g + 120, 0); c.lineTo(d + 120, 0); c.lineTo(d - 120, H); c.lineTo(g - 120, H)
    c.fill()
  })
  let y = MARGE
  if (photo) {
    const ratio = Math.max(L / photo.width, PHOTO_H / photo.height)
    const [l, h] = [L / ratio, PHOTO_H / ratio]
    c.drawImage(photo, (photo.width - l) / 2, (photo.height - h) / 2, l, h, 0, 0, L, PHOTO_H)
    photo.close()
    y = PHOTO_H + 40
  }
  c.fillStyle = couleur('--encre')
  c.textBaseline = 'top'
  police(48)
  c.fillText(carte.sur, MARGE, y, largeur)
  y += photo ? 70 : 150

  // Le gros texte sur une ligne, ou deux s'il est long (« Co-champions du monde »).
  const mesurer = (texte, taille) => { police(taille, true); return c.measureText(texte).width }
  const mots = carte.gros.split(' ')
  const lignes = mesurer(carte.gros, photo ? 150 : 190) <= largeur ? [carte.gros] : mots.length > 1 ? enLignes(carte.gros, largeur, (t) => mesurer(t, photo ? 150 : 190)) : [carte.gros]
  const taille = Math.min(...lignes.map((t) => tailleQuiTient(t, { max: photo ? 190 : 340, min: 60, largeur, mesurer })))
  police(taille, true)
  for (const t of lignes) { c.fillText(t, MARGE, y); y += taille * 0.95 }
  y += 24
  const tailleTitre = tailleQuiTient(carte.titre, { max: photo ? 84 : 130, min: 64, largeur, mesurer })
  police(tailleTitre, true)
  for (const t of enLignes(carte.titre, largeur, (x) => c.measureText(x).width).slice(0, 2)) { c.fillText(t, MARGE, y); y += tailleTitre * 1.05 }
  y += 12
  police(40)
  for (const t of carte.lignes.flatMap((x) => enLignes(x, largeur, (z) => c.measureText(z).width))) { if (y < H - 190) c.fillText(t, MARGE, y); y += 54 }

  // Le logo, dans un cartouche sombre qui reste lisible sur toutes les couleurs.
  c.fillRect(0, H - 130, L, 130)
  police(84, true)
  c.textBaseline = 'middle'
  c.fillStyle = couleur('--blanc')
  c.fillText('B', MARGE, H - 62)
  let x = MARGE + c.measureText('B').width
  c.fillStyle = couleur('--orange')
  c.fillText('/', x, H - 62)
  x += c.measureText('/').width
  c.fillStyle = couleur('--blanc')
  c.fillText('ro', x, H - 62)
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/jpeg', 0.92))
}
